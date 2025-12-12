<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Job;
use Inertia\Inertia;

class JobListingController extends Controller
{
    public function index(\Illuminate\Http\Request $request)
    {
        $filters = $request->only(['search', 'location', 'placement']);

        $jobs = Job::query()
            ->when($request->search, function ($query, $search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($request->location, function ($query, $location) {
                $query->where('location', 'like', "%{$location}%");
            })
            ->when($request->placement, function ($query, $placement) {
                $query->where('placement', $placement);
            })
            ->latest()
            ->paginate(50)
            ->withQueryString();

        return Inertia::render('public/job-listing', [
            'jobs' => $jobs,
            'filters' => $filters,
        ]);
    }
}
