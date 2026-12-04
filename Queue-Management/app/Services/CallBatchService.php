<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BookingCall;
use App\Models\Setting;
use App\Models\Trip;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\QueryException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CallBatchService
{
    /**
     * @return Collection<int, BookingCall>
     */
    public function callNext(Trip $trip, User $driver, ?int $count = null): Collection
    {
        try {
            return DB::transaction(
                fn () => $this->callInsideTransaction($trip, $driver, $count),
                3
            );
        } catch (QueryException $e) {
            if (($e->errorInfo[1] ?? null) === 1062 ||
                ($e->errorInfo[0] ?? null) === '23505') {
                abort(409, 'Some students were just called by another driver. Please try again.');
            }

            throw $e;
        }
    }

    private function callInsideTransaction(
        Trip $trip,
        User $driver,
        ?int $count
    ): Collection {
        $trip = Trip::lockForUpdate()->findOrFail($trip->id);
        $trip->load('bus');

        if (! in_array($trip->status, ['scheduled', 'boarding'], true)) {
            abort(409, "Students cannot be called for this trip because it is {$trip->status}.");
        }

        if (! $trip->bus || $trip->bus->status !== 'active') {
            abort(409, 'This bus is not active or has no assigned bus.');
        }

        // Count occupied seats from actual bookings assigned to this trip.
        $countedStatuses = [
            'provisional',
            'confirmed',
            'called',
            'boarded',
        ];

        $assignedBookings = Booking::where('trip_id', $trip->id)
            ->whereIn('status', $countedStatuses);

        $seatsTaken = (clone $assignedBookings)->count();

        $prioritySeatsTaken = (clone $assignedBookings)
            ->where('lane', 'priority')
            ->count();

        $seatsFree = max(0, (int) $trip->bus->capacity - $seatsTaken);

        if ($seatsFree <= 0) {
            abort(409, 'The bus is full.');
        }

        $batchSize = $count
            ? min($count, $seatsFree)
            : $seatsFree;

        $prioritySeatsFree = max(
            0,
            (int) $trip->bus->priority_seats - $prioritySeatsTaken
        );

        // Priority students get priority seats first.
        $priority = $this->waiting(
            $trip,
            'priority',
            min($batchSize, $prioritySeatsFree)
        );

        // Unused priority seats are available to general students.
        $general = $this->waiting(
            $trip,
            'general',
            $batchSize - $priority->count()
        );

        $students = $priority->concat($general);

        if ($students->isEmpty()) {
            return collect();
        }

        $students->load('user:id,name,student_id');

        $calledAt = now();

        $deadline = $calledAt->copy()->addMinutes(
            Setting::getInt('call_deadline_minutes', 5)
        );

        $calls = collect();

        foreach ($students as $booking) {

            // A previously skipped student may have no trip assignment.
            // Assign them to this trip before creating their new call.
            if ($booking->trip_id === null) {
                $booking->forceFill([
                    'trip_id' => $trip->id,
                ])->save();
            }

            $call = BookingCall::create([
                'booking_id' => $booking->id,
                'trip_id' => $trip->id,
                'called_by' => $driver->id,
                'seat_type' => $booking->lane,
                'called_at' => $calledAt,
                'deadline_at' => $deadline,
                'outcome' => 'pending',
            ]);

            $booking->forceFill([
                'status' => 'called',
            ])->save();

            $calls->push($call->setRelation('booking', $booking));
        }

        if ($trip->status === 'scheduled') {
            $trip->update([
                'status' => 'boarding',
            ]);
        }

        return $calls;
    }

    /**
     * Find students eligible for this specific trip.
     *
     * Eligible bookings are:
     * 1. Assigned to this trip; or
     * 2. Unassigned because they were skipped on an earlier trip.
     *
     * Legacy unassigned bookings without skip history are not automatically selected.
     */
    private function waiting(
        Trip $trip,
        string $lane,
        int $limit
    ): EloquentCollection {
        if ($limit <= 0) {
            return new EloquentCollection();
        }

        return Booking::where('route_id', $trip->route_id)
            ->where('queue_date', $trip->departs_at->toDateString())
            ->where('lane', $lane)
            ->where('status', 'confirmed')
            ->where(function ($query) use ($trip) {

                // Normal booking explicitly assigned to this trip.
                $query->where('trip_id', $trip->id)

                    // Or a student released from an earlier trip after a skip.
                    ->orWhere(function ($previousTrip) use ($trip) {
                        $previousTrip
                            ->whereNull('trip_id')
                            ->whereHas('calls', function ($calls) use ($trip) {
                                $calls
                                    ->where('outcome', 'skipped')
                                    ->where('trip_id', '!=', $trip->id);
                            });
                    });
            })
            ->whereDoesntHave(
                'calls',
                fn ($query) => $query->where('trip_id', $trip->id)
            )
            ->with('calls')
            ->orderBy('queue_number')
            ->orderBy('id')
            ->limit($limit)
            ->lockForUpdate()
            ->get();
    }
}