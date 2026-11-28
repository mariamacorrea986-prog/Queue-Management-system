<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('route_id')->constrained('routes')->restrictOnDelete();

            $table->enum('lane', ['general', 'priority'])->default('general');

            $table->foreignId('priority_claim_id')
                ->nullable()
                ->constrained('priority_claims')
                ->restrictOnDelete();

            // Unique per check-in attempt, preventing duplicate bookings after network retries.
            $table->uuid('request_id')->unique();

            // Millisecond precision for accurate ordering of check-in requests.
            $table->dateTime('arrived_at', 3);
            $table->dateTime('received_at', 3);

            // Nullable GPS information.
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->decimal('accuracy_m', 8, 2)->nullable();

            $table->enum('status', [
                'provisional',
                'confirmed',
                'called',
                'boarded',
                'expired',
                'cancelled'
            ])->default('provisional');

            $table->date('queue_date');

            $table->unsignedInteger('queue_number')->nullable();

            $table->dateTime('confirmed_at', 3)->nullable();

            $table->foreignId('checked_in_by')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();

            // Stores user_id only while the booking is active.
            // Stored generated columns support both MySQL and PostgreSQL.
            $table->unsignedBigInteger('active_user_id')
                ->nullable()
                ->storedAs(
                    "CASE WHEN status IN ('provisional','confirmed','called') THEN user_id ELSE NULL END"
                );

            $table->timestamps(3);

            // Prevents a student from having multiple active bookings.
            $table->unique('active_user_id');

            $table->unique(
                ['route_id', 'queue_date', 'lane', 'queue_number'],
                'bookings_queue_number_unique'
            );

            $table->index(
                ['route_id', 'lane', 'status', 'arrived_at'],
                'bookings_queue_order_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
