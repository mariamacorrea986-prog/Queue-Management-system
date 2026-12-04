<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BookingCall;
use App\Models\Setting;
use Illuminate\Support\Facades\DB;

class BoardingService
{
    public function board(BookingCall $call): BookingCall
    {
        return DB::transaction(function () use ($call) {

            $call = BookingCall::lockForUpdate()->findOrFail($call->id);

            $this->assertPending($call);

            $booking = Booking::lockForUpdate()->findOrFail($call->booking_id);

            $call->forceFill([
                'outcome' => 'boarded',
                'outcome_at' => now(),
            ])->save();

            // Keep the trip assignment: boarded students still occupy seats.
            $booking->forceFill([
                'status' => 'boarded',
            ])->save();

            return $call->setRelation('booking', $booking);
        });
    }

    public function skip(BookingCall $call): BookingCall
    {
        return DB::transaction(function () use ($call) {

            $call = BookingCall::lockForUpdate()->findOrFail($call->id);

            $this->assertPending($call);

            // A student cannot be skipped before their deadline.
            if (now()->lt($call->deadline_at)) {
                abort(
                    409,
                    'The student still has time to board (until '
                    .$call->deadline_at->format('H:i:s')
                    .' UTC).'
                );
            }

            $booking = Booking::lockForUpdate()->findOrFail($call->booking_id);

            // Count previous skips from the preserved call history.
            $skips = BookingCall::where('booking_id', $booking->id)
                ->where('outcome', 'skipped')
                ->count() + 1;

            $call->forceFill([
                'outcome' => 'skipped',
                'outcome_at' => now(),
            ])->save();

            $newStatus = $skips >= Setting::getInt('max_skips', 2)
                ? 'expired'
                : 'confirmed';

            // Release the old trip's seat while preserving queue number
            // and all call history.
            $booking->forceFill([
                'status' => $newStatus,
                'trip_id' => null,
            ])->save();

            return $call->setRelation('booking', $booking);
        });
    }

    private function assertPending(BookingCall $call): void
    {
        if ($call->outcome !== 'pending') {
            abort(
                409,
                "This call has already been decided (it is {$call->outcome})."
            );
        }
    }
}