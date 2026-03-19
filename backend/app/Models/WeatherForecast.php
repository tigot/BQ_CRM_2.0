<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class WeatherForecast extends Model
{
    use HasFactory;

    protected $fillable = ['date', 'temp_min', 'temp_max', 'condition', 'description', 'raw_data'];

    protected $casts = [
        'date' => 'date',
        'raw_data' => 'array',
        'temp_min' => 'float',
        'temp_max' => 'float',
    ];
}
