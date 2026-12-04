<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Trip;

class ManifestService
{
    public function for(Trip $trip): array
    {
        $trip->load(['route.origin', 'route.destination', 'bus']);

        // Keep the complete call history for this trip.
        $calls = $trip->bookingCalls()
            ->with('booking.user:id,name,student_id')
            ->orderBy('called_at')
            ->orderBy('id')
            ->get();

        // Count actual bookings assigned to this trip, not call records.
        // A booking occupies a seat even before the driver calls the student.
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

        // Show assigned students who have not yet been called.
        // Provisional bookings are included so they appear immediately.
        $waiting = Booking::where('trip_id', $trip->id)
            ->whereIn('status', ['provisional', 'confirmed'])
            ->whereDoesntHave('calls', fn ($query) =>
                $query->where('trip_id', $trip->id)
            )
            ->with(['user:id,name,student_id', 'calls'])
            ->get()
            ->sortBy(fn ($booking) => [
                $booking->lane === 'priority' ? 0 : 1,
                $booking->queue_number ?? PHP_INT_MAX,
                $booking->received_at?->timestamp ?? 0,
                $booking->id,
            ])
            ->values();

        $capacity = (int) ($trip->bus?->capacity ?? 0);

        return [
            'seats' => [
                'capacity' => $capacity,
                'priority_seats' => (int) ($trip->bus?->priority_seats ?? 0),
                'taken' => $taken,
                'available' => max(0, $capacity - $taken),
                'priority_taken' => $priorityTaken,
            ],
            'calls' => $calls,
            'waiting' => $waiting,
        ];
    }
}