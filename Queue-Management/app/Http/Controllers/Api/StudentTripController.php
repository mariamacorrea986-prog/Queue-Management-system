<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use Illuminate\Http\Request;

class StudentTripController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'route_id' => ['required', 'integer', 'exists:routes,id'],
            'date' => ['sometimes', 'date_format:Y-m-d'],
        ]);

        $date = $validated['date'] ?? today()->toDateString();

        $trips = Trip::query()
            ->where('route_id', $validated['route_id'])
            ->whereDate('departs_at', $date)
            ->where('status', 'scheduled')
            ->with([
                'bus',
                'driver:id,name',
            ])
            ->orderBy('departs_at')
            ->get()
            ->map(function (Trip $trip) {
                $activeBookings = $trip->bookings()
                    ->whereIn('status', [
                        'provisional',
                        'confirmed',
                        'called',
                        'boarded',
                    ]);

                $taken = (clone $activeBookings)->count();

                $priorityTaken = (clone $activeBookings)
                    ->where('lane', 'priority')
                    ->count();

                $capacity = $trip->bus?->capacity ?? 0;
                $priorityCapacity = $trip->bus?->priority_seats ?? 0;

                return [
                    'id' => $trip->id,
                    'route_id' => $trip->route_id,
                    'departs_at' => $trip->departs_at->toIso8601String(),
                    'status' => $trip->status,

                    'bus' => $trip->bus ? [
                        'id' => $trip->bus->id,
                        'plate_number' => $trip->bus->plate_number,
                        'capacity' => $capacity,
                        'priority_seats' => $priorityCapacity,
                    ] : null,

                    'driver' => $trip->driver ? [
                        'name' => $trip->driver->name,
                    ] : null,

                    'seats' => [
                        'capacity' => $capacity,
                        'taken' => $taken,
                        'available' => max(0, $capacity - $taken),

                        'priority_capacity' => $priorityCapacity,
                        'priority_taken' => $priorityTaken,
                        'priority_available' => max(
                            0,
                            $priorityCapacity - $priorityTaken
                        ),
                    ],
                ];
            });

        return response()->json([
            'data' => $trips,
        ]);
    }
}