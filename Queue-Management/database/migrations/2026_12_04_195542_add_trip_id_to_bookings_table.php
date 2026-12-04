<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('trip_id')
                ->nullable()
                ->after('route_id')
                ->constrained('trips')
                ->nullOnDelete();

            $table->index(
                ['trip_id', 'status'],
                'bookings_trip_status_index'
            );
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_trip_status_index');
            $table->dropConstrainedForeignId('trip_id');
        });
    }
};