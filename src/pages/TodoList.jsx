import { useState, useEffect } from "react";
import Header from "../components/layout/Header";
import { useOutletContext } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { Card, CardHeader } from "../components/ui/Card";
import { Label, Input, Select } from "../components/ui/Field";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import {
  LuPlus,
  LuSearch,
  LuFilter,
  LuCheck,
  LuClock,
  LuArchive,
  LuFolder,
  LuChartPie,
  LuListChecks,
} from "react-icons/lu";

ChartJS.register(ArcElement, Tooltip, Legend);

const defaultTasks = [
  { id: 1, title: "Finalize Q4 Financial Report", dueDate: "Today, 5:00 PM", urgency: "urgent", category: "Finance", completed: false },
  { id: 2, title: "Review Developer API Documentation", dueDate: "Oct 26, 10:00 AM", urgency: "medium", category: "Projects", completed: false },
  { id: 3, title: "Client Feedback Implementation", dueDate: "Tomorrow, 9:00 AM", urgency: "urgent", category: "Design", completed: false },
  { id: 4, title: "Restock Desk Supplies", dueDate: "Oct 30, 2:00 PM", urgency: "low", category: "Personal", completed: false },
];

const categories = ["Work", "Personal", "Study"];

const urgencyTone = { urgent: "danger", medium: "warning", low: "success" };
const urgencyBorder = { urgent: "border-l-danger", medium: "border-l-warning", low: "border-l-success" };

export default function TodoList() {
  const { toggleSidebar } = useOutletContext();
  const [uid, setUid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [newTask, setNewTask] = useState({ title: "", dueDate: "", urgency: "low", category: "" });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        const ref = doc(db, "todos", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists() && snap.data().tasks) {
          setTasks(snap.data().tasks);
        } else {
          setTasks(defaultTasks);
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const saveToFirestore = async (updated) => {
    if (!uid) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "todos", uid), { tasks: updated }, { merge: true });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = (id) => {
    const updated = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setTasks(updated);
    saveToFirestore(updated);
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    const updated = [...tasks, { id: Date.now(), ...newTask, completed: false }];
    setTasks(updated);
    saveToFirestore(updated);
    setNewTask({ title: "", dueDate: "", urgency: "low", category: "" });
  };

  const filteredTasks = tasks.filter((t) => {
    if (activeTab === "pending") return !t.completed;
    if (activeTab === "completed") return t.completed;
    return false;
  });

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const urgentCount = tasks.filter((t) => t.urgency === "urgent" && !t.completed).length;
  const completionRate = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const analyticsData = {
    labels: ["Urgent", "Medium", "Low"],
    datasets: [{
      data: [
        tasks.filter((t) => t.urgency === "urgent").length,
        tasks.filter((t) => t.urgency === "medium").length,
        tasks.filter((t) => t.urgency === "low").length,
      ],
      backgroundColor: ["#ef4444", "#f59e0b", "#10b981"],
      borderWidth: 0,
    }],
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <Header title="To-Do List" subtitle="Loading..." onMenuToggle={toggleSidebar} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Header
        title="To-Do List"
        subtitle={new Date().toLocaleTimeString() + " · " + new Date().toLocaleDateString()}
        onMenuToggle={toggleSidebar}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left: Task Creation */}
        <Card className="min-h-[420px]">
          <CardHeader icon={LuPlus} iconColor="primary" title="New Task" subtitle="Create a task" />
          <form onSubmit={addTask} className="space-y-4">
            <div>
              <Label>Task Title</Label>
              <Input placeholder="What needs to be done?" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Due Date</Label>
                <Input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} />
              </div>
              <div>
                <Label>Urgency</Label>
                <Select value={newTask.urgency} onChange={(e) => setNewTask({ ...newTask, urgency: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
            </div>
            <div>
              <Label>Category (Optional)</Label>
              <div className="flex gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors duration-150 ${
                      newTask.category === cat
                        ? "bg-primary text-white border-primary"
                        : "border-border text-text-secondary hover:border-border-hover hover:text-text-primary"
                    }`}
                    onClick={() => setNewTask({ ...newTask, category: newTask.category === cat ? "" : cat })}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full">Create Task</Button>
            {saving && <p className="text-xs text-text-faint text-center">Saving...</p>}
          </form>
        </Card>

        {/* Right: Task List */}
        <Card className="min-h-[420px]">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <div className="flex gap-1 bg-bg-inset border border-border rounded-lg p-1">
              {[
                { key: "pending", label: `Pending (${pendingCount})`, icon: LuClock },
                { key: "completed", label: "Completed", icon: LuCheck },
                { key: "archived", label: "Archived", icon: LuArchive },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors duration-150 border-none ${
                    activeTab === tab.key ? "bg-primary text-white" : "bg-transparent text-text-muted hover:text-text-primary"
                  }`}
                >
                  <tab.icon size={13} />
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="icon-sm"><LuFilter size={15} /></Button>
              <Button variant="secondary" size="icon-sm"><LuSearch size={15} /></Button>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <p className="text-sm text-text-muted py-12 text-center">Nothing here.</p>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center gap-4 px-4 py-3.5 rounded-lg bg-bg-inset border border-border/60 border-l-[3px] ${urgencyBorder[task.urgency]} hover:border-border-hover transition-colors duration-150`}
                >
                  <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id)} className="w-4.5 h-4.5 rounded cursor-pointer accent-success shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm font-medium mb-1 truncate ${task.completed ? "line-through text-text-faint" : "text-text-primary"}`}>
                      {task.title}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      <span className="flex items-center gap-1"><LuClock size={12} /> {task.dueDate}</span>
                      {task.category && <span className="flex items-center gap-1"><LuFolder size={12} /> {task.category}</span>}
                    </div>
                  </div>
                  <Badge tone={urgencyTone[task.urgency]}>{task.urgency}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom: Task Analytics */}
      <Card>
        <CardHeader icon={LuChartPie} iconColor="primary" title="Task Analytics" subtitle="Overview of your workload" />
        <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-8 items-center">
          <div className="w-[180px] h-[180px] mx-auto">
            <Doughnut data={analyticsData} options={{ plugins: { legend: { display: false } }, cutout: "68%" }} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-bg-inset border border-border rounded-xl p-5 text-center">
              <LuListChecks size={18} className="text-primary mb-2 mx-auto" />
              <div className="text-xl font-bold text-text-primary">{tasks.length}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">Total Tasks</div>
            </div>
            <div className="bg-bg-inset border border-border rounded-xl p-5 text-center">
              <LuCheck size={18} className="text-success mb-2 mx-auto" />
              <div className="text-xl font-bold text-text-primary">{completionRate}%</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">Completion Rate</div>
            </div>
            <div className="bg-bg-inset border border-border rounded-xl p-5 text-center">
              <LuClock size={18} className="text-warning mb-2 mx-auto" />
              <div className="text-xl font-bold text-text-primary">{pendingCount}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">Pending</div>
            </div>
            <div className="bg-bg-inset border border-border rounded-xl p-5 text-center">
              <LuClock size={18} className="text-danger mb-2 mx-auto" />
              <div className="text-xl font-bold text-text-primary">{urgentCount}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">Urgent</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
