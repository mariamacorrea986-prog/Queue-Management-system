<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Trip extends Model
{
    use HasFactory;

    protected $fillable = ['route_id', 'bus_id', 'driver_id', 'departs_at', 'status'];

    protected function casts(): array
    {
        return ['departs_at' => 'datetime'];
    }

    public function route(): BelongsTo
    {
        return $this->belongsTo(Route::class);
    }

    public function bus(): BelongsTo
    {
        return $this->belongsTo(Bus::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'driver_id');
    }

    public function bookingCalls(): HasMany
    {
        return $this->hasMany(BookingCall::class);
    }
public function bookings(): HasMany
{
    return $this->hasMany(Booking::class);
}
}
