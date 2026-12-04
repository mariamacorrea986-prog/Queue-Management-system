<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\PriorityClaim;
use App\Models\Route;
use App\Models\Setting;
use App\Models\Trip;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

// Check-in creates a provisional booking.
// Queue numbers are assigned later by the confirmation command.
class BookingCheckInService
{
    public function __construct(private GeoService $geo) {}

    /**
     * @return array{0: Booking, 1: bool}
     */
    public function checkIn(User $user, array $data): array
    {
        // Return an existing booking when the same request is retried.
        $existing = Booking::where('request_id', $data['request_id'])->first();

        if ($existing) {
            return $this->existingFor($user, $existing);
        }

        try {
            return DB::transaction(function () use ($user, $data) {

                // Lock the student record to prevent simultaneous active bookings.
                $lockedUser = User::whereKey($user->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedUser->consent_given_at === null) {
                    abort(403, 'Please accept the location notice before checking in.');
                }

                if ($this->hasActiveBooking($lockedUser)) {
                    abort(409, 'You already have an active booking.');
                }

                // Load and lock the selected trip.
                $trip = Trip::whereKey($data['trip_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                // A student can only book a scheduled trip.
                if ($trip->status !== 'scheduled') {
                    throw ValidationException::withMessages([
                        'trip_id' => ['This trip is no longer available for booking.'],
                    ]);
                }

                // The selected trip must belong to the selected route.
                if ((int) $trip->route_id !== (int) $data['route_id']) {
                    throw ValidationException::withMessages([
                        'trip_id' => ['The selected trip does not belong to this route.'],
                    ]);
                }

                $route = Route::with('origin')->findOrFail($data['route_id']);

                $received = now();

                $arrived = Carbon::parse($data['arrived_at'])
                    ->setTimezone(config('app.timezone'));

                // The trip and check-in must be for the same calendar date.
                if ($trip->departs_at->toDateString() !== $arrived->toDateString()) {
                    throw ValidationException::withMessages([
                        'trip_id' => ['The selected trip is not scheduled for your check-in date.'],
                    ]);
                }

                // Preserve all existing GPS and arrival-time checks.
                $this->assertCheckInIsValid(
                    $route,
                    $data,
                    $arrived,
                    $received
                );

                $trip->loadMissing('bus');

                if (! $trip->bus) {
                    throw ValidationException::withMessages([
                        'trip_id' => ['This trip does not have a bus assigned.'],
                    ]);
                }

                $capacity = (int) $trip->bus->capacity;
                $priorityCapacity = min(
                    (int) $trip->bus->priority_seats,
                    $capacity
                );

                if ($capacity < 1) {
                    throw ValidationException::withMessages([
                        'trip_id' => ['This trip does not have a valid seat capacity.'],
                    ]);
                }

                // Count all seats already reserved on this trip.
                // Boarded passengers continue occupying their seats.
                $countedStatuses = [
                    'provisional',
                    'confirmed',
                    'called',
                    'boarded',
                ];

                $assignedBookings = Booking::where('trip_id', $trip->id)
                    ->whereIn('status', $countedStatuses);

                $taken = (clone $assignedBookings)->count();

                $priorityTaken = (clone $assignedBookings)
                    ->where('lane', 'priority')
                    ->count();

                $generalTaken = (clone $assignedBookings)
                    ->where('lane', 'general')
                    ->count();

                if ($taken >= $capacity) {
                    throw ValidationException::withMessages([
                        'trip_id' => ['This bus is full. Please select another trip.'],
                    ]);
                }

                // Check whether the student has an approved priority claim.
                $claim = $this->usablePriorityClaim($lockedUser);

                if ($claim) {
                    if ($priorityTaken >= $priorityCapacity) {
                        throw ValidationException::withMessages([
                            'trip_id' => [
                                'The priority seats on this trip are full. Please select another trip.',
                            ],
                        ]);
                    }

                    $lane = 'priority';
                } else {
                    // Keep priority seats reserved for eligible passengers.
                    $generalCapacity = $capacity - $priorityCapacity;

                    if ($generalTaken >= $generalCapacity) {
                        throw ValidationException::withMessages([
                            'trip_id' => [
                                'The general seats on this trip are full. Please select another trip.',
                            ],
                        ]);
                    }

                    $lane = 'general';
                }

                // Create the provisional booking and assign it immediately
                // to the trip selected by the student.
                $booking = new Booking;

                $booking->forceFill([
                    'user_id' => $lockedUser->id,
                    'route_id' => $route->id,
                    'trip_id' => $trip->id,
                    'lane' => $lane,
                    'priority_claim_id' => $claim?->id,
                    'request_id' => $data['request_id'],
                    'arrived_at' => $arrived,
                    'received_at' => $received,
                    'latitude' => $data['latitude'],
                    'longitude' => $data['longitude'],
                    'accuracy_m' => $data['accuracy_m'],
                    'status' => 'provisional',
                    'queue_date' => $arrived->toDateString(),
                ]);

                $booking->save();

                return [$booking->refresh(), true];
            }, 3);

        } catch (QueryException $e) {
            return $this->handleDuplicate(
                $e,
                $user,
                $data['request_id']
            );
        }
    }

    private function hasActiveBooking(User $user): bool
    {
        return Booking::where('user_id', $user->id)
            ->whereIn('status', Booking::ACTIVE_STATUSES)
            ->exists();
    }

    // Never reveal another student's booking through a reused request ID.
    private function existingFor(User $user, Booking $existing): array
    {
        if ((int) $existing->user_id !== (int) $user->id) {
            abort(409, 'This request id has already been used.');
        }

        return [$existing, false];
    }

    // Handle duplicate-key errors from MySQL and PostgreSQL.
    private function handleDuplicate(
        QueryException $e,
        User $user,
        string $requestId
    ): array {
        $mysqlCode = $e->errorInfo[1] ?? null;
        $sqlState = $e->errorInfo[0] ?? null;

        $isDuplicate = $mysqlCode === 1062 || $sqlState === '23505';

        if (! $isDuplicate) {
            throw $e;
        }

        if (str_contains($e->getMessage(), 'request_id')) {
            $existing = Booking::where('request_id', $requestId)->first();

            if ($existing) {
                return $this->existingFor($user, $existing);
            }
        }

        abort(409, 'You already have an active booking.');
    }

    private function assertCheckInIsValid(
        Route $route,
        array $data,
        Carbon $arrived,
        Carbon $received
    ): void {
        $errors = [];

        if (! $route->origin || ! $route->origin->is_active) {
            $errors['route_id'] = [
                'Check-in is not available at this station right now.',
            ];
        }

        // Arrival time must not be in the future or older than the grace window.
        $grace = Setting::getInt('grace_window_minutes', 5);

        if ($arrived->gt($received)) {
            $errors['arrived_at'] = [
                'The arrival time cannot be in the future. Check your phone clock.',
            ];
        } elseif ($arrived->lt($received->copy()->subMinutes($grace))) {
            $errors['arrived_at'] = [
                "This check-in is older than {$grace} minutes and can no longer be accepted.",
            ];
        }

        // GPS accuracy: a larger number means a less accurate reading.
        $accuracy = (float) $data['accuracy_m'];
        $maxAccuracy = Setting::getInt('max_gps_accuracy_m', 100);

        if ($route->origin) {
            $distance = $this->geo->distanceMeters(
                (float) $data['latitude'],
                (float) $data['longitude'],
                (float) $route->origin->latitude,
                (float) $route->origin->longitude,
            );

            if ($accuracy > $maxAccuracy) {
                $errors['accuracy_m'] = [
                    'Your device reported location accuracy of about '
                    .round($accuracy)
                    ." m; this check-in accepts up to {$maxAccuracy} m. Enable precise location and try again.",
                ];
            } elseif ($distance > $route->origin->radius_m + $accuracy) {
                $errors['location'] = [
                    'Your reported position is about '
                    .round($distance)
                    ." m from the saved {$route->origin->name} pin (station radius "
                    .$route->origin->radius_m
                    .' m; GPS accuracy about '
                    .round($accuracy)
                    .' m). If you are at the station, ask an operator to correct its map pin or radius.',
                ];
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    // Priority lane only with an approved claim that has not expired.
    private function usablePriorityClaim(User $user): ?PriorityClaim
    {
        return PriorityClaim::usable()
            ->where('user_id', $user->id)
            ->latest('id')
            ->first();
    }
}