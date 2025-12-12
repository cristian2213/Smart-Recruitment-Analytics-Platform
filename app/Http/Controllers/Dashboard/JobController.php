<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\User\PermissionEnum;
use App\Enums\User\RoleEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Job\JobRequest;
use App\Models\Job;
use App\Models\User;
use App\Traits\UserAccessTrait;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Stevebauman\Purify\Facades\Purify;

class JobController extends Controller
{
    use UserAccessTrait;

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): Response
    {
        $searchQuery = $request->query('query');

        $this->userCanOrFail(PermissionEnum::ViewJobs);
        $role = $this->userRole();

        if ($this->isHRManager()) {
            $this->userCanOrFail(PermissionEnum::ReadOwnJobs);
        }

        $searchCb = function (Builder $query) use ($searchQuery) {
            $query->where(function ($q) use ($searchQuery) {
                $q->where('id', 'like', "%{$searchQuery}%")
                    ->orWhere('title', 'like', "%{$searchQuery}%")
                    ->orWhere('location', 'like', "%{$searchQuery}%")
                    ->orWhere('salary', 'like', "%{$searchQuery}%")
                    ->orWhere('status', 'like', "%{$searchQuery}%")
                    ->orWhere('created_at', 'like', "%{$searchQuery}%");
            });
        };

        $jobs = [];

        if ($this->isAdmin()) {
            $jobs = Job::with(['creator:id,name,avatar', 'recruiter:id,name,avatar'])
                ->select([
                    'id',
                    'title',
                    'location',
                    'salary',
                    'status',
                    'user_id',
                    'recruiter_id',
                    'created_at',
                    'updated_at',
                ])
                ->withCount('applications')
                ->when($searchQuery, $searchCb)
                ->latest('id')
                ->paginate(10)
                ->withQueryString();

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->get();
        }

        if ($this->isHRManager()) {
            $jobs = Job::with(['creator:id,name', 'recruiter:id,name'])
                ->select([
                    'id',
                    'title',
                    'location',
                    'salary',
                    'status',
                    'user_id',
                    'recruiter_id',
                    'created_at',
                    'updated_at',
                ])
                ->where('user_id', $this->userId())
                ->when($searchQuery, $searchCb)
                ->latest('id')
                ->paginate(10)
                ->withQueryString();

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->where('users.created_by', $this->userId())
                ->get();

        }

        return Inertia::render('dashboard/job-menu/jobs', [
            'jobs' => $jobs,
            'formOptions' => [
                'recruiters' => $recruiters,
            ],
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $is_admin = $this->isAdmin();
        $is_hr_manager = $this->isHRManager();

        if (! $is_admin && ! $is_hr_manager) {
            abort(403, 'You are not authorized to create a job');
        }

        if ($is_admin) {
            $this->userCanOrFail(PermissionEnum::CreateJobs);

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->get();
        }

        if ($is_hr_manager) {
            $this->userCanOrFail(PermissionEnum::CreateOwnJobs);

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->where('users.created_by', $this->userId())
                ->get();
        }

        return Inertia::render('dashboard/job-menu/job', [
            'edit' => false,
            'job' => null,
            'formOptions' => [
                'recruiters' => $recruiters,
            ],
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(JobRequest $request)
    {
        $is_admin = $this->isAdmin();
        $is_hr_manager = $this->isHRManager();

        if (! $is_admin && ! $is_hr_manager) {
            abort(403, 'You are not authorized to edit this job');
        }

        $validated = $request->validated();

        if (isset($validated['description'])) {
            $validated['description'] = Purify::clean($validated['description']);
        }

        $payload = [
            ...$validated,
            'user_id' => $this->userId(),
        ];

        if ($is_admin) {
            $this->userCanOrFail(PermissionEnum::CreateJobs);
            $job = Job::create($payload);
        }

        if ($is_hr_manager) {
            $this->userCanOrFail(PermissionEnum::CreateOwnJobs);
            $job = Job::create($payload);
        }

        return back()->with('message', 'Job created successfully');
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        $is_admin = $this->isAdmin();
        $is_hr_manager = $this->isHRManager();

        if (! $is_admin && ! $is_hr_manager) {
            abort(403, 'You are not authorized to edit this job');
        }

        if ($is_admin) {
            $this->userCanOrFail(PermissionEnum::UpdateJobs);

            $job = Job::findOrFail($id);

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->get();
        }

        if ($is_hr_manager) {
            $this->userCanOrFail(PermissionEnum::UpdateOwnJobs);

            $job = Job::where('user_id', $this->userId())
                ->findOrFail($id);

            $recruiters = User::query()
                ->select('users.id', 'users.name', 'users.last_name')
                ->join('users_roles', function (JoinClause $join) {
                    $join->on('users.id', '=', 'users_roles.user_id');
                })
                ->join('roles', function (JoinClause $join) {
                    $join->on('users_roles.role_id', '=', 'roles.id');
                })
                ->where('roles.role', RoleEnum::Recruiter->value)
                ->where('users.created_by', $this->userId())
                ->get();
        }

        return Inertia::render('dashboard/job-menu/job', [
            'edit' => true,
            'job' => $job,
            'formOptions' => [
                'recruiters' => $recruiters,
            ],
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(JobRequest $request, string $id)
    {
        $is_admin = $this->isAdmin();
        $is_hr_manager = $this->isHRManager();

        if (! $is_admin && ! $is_hr_manager) {
            abort(403, 'You are not authorized to edit this job');
        }

        $validated = $request->validated();

        if ($is_admin) {
            $this->userCanOrFail(PermissionEnum::UpdateJobs);
            $job = Job::findOrFail($id);
        }

        if ($is_hr_manager) {
            $this->userCanOrFail(PermissionEnum::UpdateOwnJobs);
            $job = Job::where('user_id', $this->userId())
                ->findOrFail($id);
        }

        if (isset($validated['description'])) {
            $desc_cleaned = Purify::clean($validated['description']);
            $job->description = $desc_cleaned;
        }

        $job->update($validated);

        return back()->with('message', 'Job updated successfully');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $is_admin = $this->isAdmin();
        $is_hr_manager = $this->isHRManager();

        if (! $is_admin && ! $is_hr_manager) {
            abort(403, 'You are not authorized to delete this job');
        }

        if ($is_admin) {
            $this->userCanOrFail(PermissionEnum::DeleteJobs);
            $job = Job::findOrFail($id);
        }

        if ($is_hr_manager) {
            $this->userCanOrFail(PermissionEnum::DeleteOwnJobs);
            $job = Job::where('user_id', $this->userId())
                ->findOrFail($id);
        }

        $job->delete();

        return back()->with('message', 'Job deleted successfully');
    }
}
