<?php

namespace App\Http\Resources;

use App\Models\Setting;
use App\Services\BookingQueueService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isProvisional = $this->status === 'provisional';

        $call = $this->relationLoaded('calls')
            ? $this->calls->firstWhere('outcome', 'pending')
            : null;

        return [
            'id' => $this->id,
            'status' => $this->status,
            'lane' => $this->lane,

            'route' => new RouteResource($this->whenLoaded('route')),

            'trip_id' => $this->trip_id,

            'trip' => $this->whenLoaded('trip', function () {
                $trip = $this->trip;

                if (! $trip) {
                    return null;
                }

                return [
                    'id' => $trip->id,
                    'departs_at' => $trip->departs_at?->toIso8601String(),

                    'bus' => $trip->bus ? [
                        'id' => $trip->bus->id,
                        'plate_number' => $trip->bus->plate_number,
                        'capacity' => $trip->bus->capacity,
                    ] : null,

                    'driver' => $trip->driver ? [
                        'name' => $trip->driver->name,
                    ] : null,
                ];
            }),

            'queue_number' => $this->queue_number,

            'queue_label' => $this->queue_number === null
                ? null
                : ($this->lane === 'priority' ? 'P' : '') . $this->queue_number,

            'provisional_position' => $isProvisional
                ? app(BookingQueueService::class)->positionOf($this->resource)
                : null,

            'arrived_at' => $this->arrived_at->format('Y-m-d\TH:i:s.v\Z'),

            'confirms_at' => $isProvisional
                ? $this->arrived_at
                    ->copy()
                    ->addMinutes(Setting::getInt('confirmation_window_minutes', 5))
                    ->format('Y-m-d\TH:i:s.v\Z')
                : null,

            'confirmed_at' => $this->confirmed_at?->format('Y-m-d\TH:i:s.v\Z'),

            'call' => $call ? [
                'deadline_at' => $call->deadline_at->toIso8601String(),
                'trip_id' => $call->trip_id,
                'departs_at' => $call->trip?->departs_at->toIso8601String(),
            ] : null,
        ];
    }
}