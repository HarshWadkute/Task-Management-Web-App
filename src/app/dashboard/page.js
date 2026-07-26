"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Plus, LogOut, CheckCircle2, Circle, Trash2, Loader2, LayoutList } from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      fetchTasks();
    }
  }, [status, router]);

  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      console.error("Failed to fetch tasks", error);
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    
    setIsCreating(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTaskTitle, description: newTaskDesc }),
      });
      if (res.ok) {
        const createdTask = await res.json();
        setTasks([createdTask, ...tasks]);
        setNewTaskTitle("");
        setNewTaskDesc("");
      }
    } catch (error) {
      console.error("Failed to create task", error);
    } finally {
      setIsCreating(false);
    }
  };

  const toggleTaskStatus = async (task) => {
    const newStatus = task.status === "completed" ? "todo" : "completed";
    
    // Optimistic update
    setTasks(tasks.map(t => t._id === task._id ? { ...t, status: newStatus } : t));

    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        // Revert on failure
        setTasks(tasks.map(t => t._id === task._id ? { ...t, status: task.status } : t));
      }
    } catch (error) {
      setTasks(tasks.map(t => t._id === task._id ? { ...t, status: task.status } : t));
      console.error("Failed to update task", error);
    }
  };

  const deleteTask = async (id) => {
    // Optimistic delete
    const previousTasks = [...tasks];
    setTasks(tasks.filter(t => t._id !== id));

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setTasks(previousTasks);
      }
    } catch (error) {
      setTasks(previousTasks);
      console.error("Failed to delete task", error);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-black" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="bg-black p-2 rounded-xl shadow-md">
                <LayoutList className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900">Task Manager</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-gray-600 hidden sm:block bg-gray-100 px-3 py-1.5 rounded-full">
                {session?.user?.name}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-black transition-colors px-3 py-2 rounded-xl hover:bg-gray-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Create Task Form */}
          <div className="md:col-span-1">
            <div className="bg-white p-6 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Create Task</h2>
              <form onSubmit={createTask} className="space-y-4">
                <div>
                  <input
                    type="text"
                    placeholder="Task title"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="block w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all"
                  />
                </div>
                <div>
                  <textarea
                    placeholder="Description (optional)"
                    rows={3}
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    className="block w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isCreating || !newTaskTitle.trim()}
                  className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-all disabled:opacity-70 active:scale-[0.98]"
                >
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span>Add Task</span>
                </button>
              </form>
            </div>
          </div>

          {/* Task List */}
          <div className="md:col-span-2 space-y-4">
            {tasks.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 text-center flex flex-col items-center justify-center">
                <div className="h-16 w-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
                  <CheckCircle2 className="h-8 w-8 text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">No tasks yet</h3>
                <p className="mt-2 text-sm text-gray-500 max-w-sm">You are all caught up! Create a new task using the form to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div 
                    key={task._id} 
                    className={`group bg-white p-5 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 flex items-start gap-4 transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:scale-[1.01] ${task.status === 'completed' ? 'opacity-60 bg-gray-50/50' : ''}`}
                  >
                    <button 
                      onClick={() => toggleTaskStatus(task)}
                      className="mt-0.5 flex-shrink-0 text-gray-300 hover:text-black transition-colors"
                    >
                      {task.status === "completed" ? (
                        <CheckCircle2 className="h-6 w-6 text-black" />
                      ) : (
                        <Circle className="h-6 w-6" />
                      )}
                    </button>
                    
                    <div className="flex-1 min-w-0 pt-0.5">
                      <h3 className={`text-base font-semibold truncate transition-colors ${task.status === 'completed' ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                        {task.title}
                      </h3>
                      {task.description && (
                        <p className={`mt-1.5 text-sm transition-colors ${task.status === 'completed' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {task.description}
                        </p>
                      )}
                    </div>
                    
                    <button 
                      onClick={() => deleteTask(task._id)}
                      className="flex-shrink-0 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 transition-all focus:opacity-100 p-2 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
