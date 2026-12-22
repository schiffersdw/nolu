<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    /** GET /api/tasks — open tasks grouped for the Home rail. ?mine=1 for the signed-in user only. */
    public function index(Request $request): JsonResponse
    {
        $tasks = Task::with(['assignee', 'patient'])
            ->whereNull('completed_at')
            ->when($request->boolean('mine'), fn ($q) => $q->where('user_id', $request->user()->id))
            ->orderBy('starts_on')->orderBy('start_time')
            ->get();

        $today = today();
        $group = fn ($t) => match (true) {
            $t->starts_on->lt($today) => 'overdue',
            $t->starts_on->isSameDay($today) => 'today',
            $t->starts_on->isSameDay($today->copy()->addDay()) => 'tomorrow',
            default => 'later',
        };
        $grouped = $tasks->groupBy($group);

        return response()->json(collect(['overdue', 'today', 'tomorrow', 'later'])->mapWithKeys(fn ($k) => [
            // most recent overdue first, like the UI
            $k => TaskResource::collection($k === 'overdue' ? $grouped->get($k, collect())->reverse()->values() : $grouped->get($k, collect())),
        ]));
    }

    public function store(Request $request): JsonResponse
    {
        $task = Task::create($this->validated($request) + ['created_by' => $request->user()->id]);

        return (new TaskResource($task->load(['assignee', 'patient'])))->response()->setStatusCode(201);
    }

    /** PATCH /api/tasks/{task} — edit, or move to another day ("Move to tomorrow"). */
    public function update(Request $request, Task $task): TaskResource
    {
        $task->update($this->validated($request, partial: true));

        return new TaskResource($task->load(['assignee', 'patient']));
    }

    /** PATCH /api/tasks/{task}/complete  { "done": true } — false undoes it. */
    public function complete(Request $request, Task $task): TaskResource
    {
        $done = $request->validate(['done' => ['required', 'boolean']])['done'];
        $task->update(['completed_at' => $done ? now() : null]);

        return new TaskResource($task->load(['assignee', 'patient']));
    }

    public function destroy(Task $task): JsonResponse
    {
        $task->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        $data = $request->validate([
            'name' => [$req, 'string', 'max:255'],
            'user_id' => [$req, 'integer', Rule::exists('users', 'id')->where('clinic_id', $this->clinicId())],
            'patient_id' => ['sometimes', 'nullable', 'integer', $this->inClinic('patients')],
            'room_id' => ['sometimes', 'nullable', 'integer', $this->inClinic('rooms')],
            'starts_on' => [$req, 'date'],
            'ends_on' => ['sometimes', 'nullable', 'date', 'after_or_equal:starts_on'],
            'all_day' => ['sometimes', 'boolean'],
            'start_time' => ['sometimes', 'nullable', 'required_if:all_day,false', 'date_format:H:i'],
            'end_time' => ['sometimes', 'nullable', 'required_if:all_day,false', 'date_format:H:i', 'after:start_time'],
            'recurrence' => ['sometimes', 'nullable', Rule::in(['Daily', 'Weekly', 'Monthly'])],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'keep_available' => ['sometimes', 'boolean'],
        ]);

        if (($data['all_day'] ?? false) === true) {
            $data['start_time'] = $data['end_time'] = null;
        }

        return $data;
    }
}
