<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Feedback;
use Illuminate\Http\Request;
use App\Http\Resources\FeedbackResource;

class FeedbackController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return FeedbackResource::collection(
            Feedback::with('user')->latest()->get()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|string|in:bug,feature,suggestion,other',
            'content' => 'required|string',
        ]);

        $feedback = Feedback::create([
            'user_id' => $request->user()->id,
            'type' => $validated['type'],
            'content' => $validated['content'],
            'status' => 'new',
        ]);

        return new FeedbackResource($feedback->load('user'));
    }

    /**
     * Display the specified resource.
     */
    public function show(Feedback $feedback)
    {
        return new FeedbackResource($feedback->load('user'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Feedback $feedback)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:new,in_progress,pending_review,resolved,closed',
        ]);

        $feedback->update($validated);

        return new FeedbackResource($feedback->load('user'));
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Feedback $feedback)
    {
        $feedback->delete();
        return response()->json(null, 204);
    }
}
