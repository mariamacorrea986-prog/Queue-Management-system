<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckInRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'route_id' => [
                'required',
                'integer',
                Rule::exists('routes', 'id')->where('is_active', true),
            ],

            'trip_id' => [
                'required',
                'integer',
                'exists:trips,id',
            ],

            'latitude' => [
                'required',
                'numeric',
                'between:-90,90',
            ],

            'longitude' => [
                'required',
                'numeric',
                'between:-180,180',
            ],

            'accuracy_m' => [
                'required',
                'numeric',
                'min:0',
            ],

            'arrived_at' => [
                'required',
                'date',
            ],

            'request_id' => [
                'required',
                'uuid',
            ],
        ];
    }
}
