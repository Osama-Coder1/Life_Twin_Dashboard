import { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import Header from "../components/layout/Header";
import { Card, CardHeader } from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import StatCard from "../components/ui/StatCard";
import { iconTone } from "../components/ui/tones";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";
import {
  LuDumbbell,
  LuWallet,
  LuListTodo,
  LuArrowRight,
  LuUser,
  LuClock,
  LuCalendarDays,
  LuRuler,
  LuWeight,
  LuFlame,
  LuTrendingUp,
  LuTrendingDown,
  LuPlus,
  LuCheckCheck,
  LuTarget,
} from "react-icons/lu";

ChartJS.register(ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

function calcBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

const chartTextColor = "#94a3b8";

export default function Dashboard() {
  const { toggleSidebar } = useOutletContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [fitness, setFitness] = useState(null);
  const [finance, setFinance] = useState(null);
  const [todos, setTodos] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const [profileSnap, fitnessSnap, financeSnap, todosSnap] = await Promise.all([
          getDoc(doc(db, "users", user.uid)),
          getDoc(doc(db, "fitness", user.uid)),
          getDoc(doc(db, "finance", user.uid)),
          getDoc(doc(db, "todos", user.uid)),
        ]);
        if (profileSnap.exists()) setProfile(profileSnap.data());
        if (fitnessSnap.exists()) setFitness(fitnessSnap.data());
        if (financeSnap.exists()) setFinance(financeSnap.data());
        if (todosSnap.exists()) setTodos(todosSnap.data());
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8">
        <Header title="Dashboard" subtitle="Your Life Twin, at a glance" onMenuToggle={toggleSidebar} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card p-7 h-56 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = profile?.name ? profile.name.split(" ")[0] : "there";
  const bmi = fitness ? calcBMI(Number(fitness.weight), Number(fitness.height)) : null;
  const calories = fitness?.weight ? Math.round(Number(fitness.weight) * 29.3) : null;
  const workoutsDone = fitness?.workoutPlan?.filter((w) => w.done).length || 0;
  const workoutsTotal = fitness?.workoutPlan?.length || 0;

  const transactions = finance?.transactions || [];
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const allTasks = todos?.tasks || [];
  const pendingTasks = allTasks.filter((t) => !t.completed);
  const completedTasks = allTasks.filter((t) => t.completed);
  const tasksTotal = allTasks.length;

  const recentActivity = [
    ...transactions.slice(0, 3).map((t) => ({
      id: `t-${t.id}`,
      icon: t.type === "income" ? LuTrendingUp : LuTrendingDown,
      color: t.type === "income" ? "success" : "danger",
      title: t.description,
      meta: `${t.category} · ${new Date(t.date).toLocaleDateString()}`,
      value: `${t.type === "income" ? "+" : "-"}$${t.amount.toFixed(2)}`,
    })),
    ...allTasks.slice(0, 3).map((t) => ({
      id: `k-${t.id}`,
      icon: t.completed ? LuCheckCheck : LuClock,
      color: t.completed ? "success" : "warning",
      title: t.title,
      meta: t.category || "General",
      value: t.completed ? "Done" : t.dueDate,
    })),
  ].slice(0, 5);

  const weeklyLabels = fitness?.workoutPlan?.map((w) => w.day.slice(0, 3)) || ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const weeklyData = fitness?.workoutPlan?.map((w) => (w.done ? 1 : 0)) || [1, 1, 1, 0, 0];

  const barData = {
    labels: weeklyLabels,
    datasets: [
      {
        label: "Completed",
        data: weeklyData,
        backgroundColor: "#3b82f6",
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };

  const barOptions = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: chartTextColor, font: { size: 11 } } },
      y: { display: false, max: 1.2 },
    },
    maintainAspectRatio: false,
  };

  const financeChartData = {
    labels: ["Income", "Expenses"],
    datasets: [{ data: [totalIncome, totalExpense], backgroundColor: ["#10b981", "#ef4444"], borderWidth: 0 }],
  };
  const tasksChartData = {
    labels: ["Completed", "Remaining"],
    datasets: [{ data: [completedTasks.length, pendingTasks.length], backgroundColor: ["#10b981", "#f59e0b"], borderWidth: 0 }],
  };
  const fitnessChartData = {
    labels: ["Done", "Remaining"],
    datasets: [{ data: [workoutsDone, Math.max(workoutsTotal - workoutsDone, 0)], backgroundColor: ["#8b5cf6", "#1f2937"], borderWidth: 0 }],
  };

  return (
    <div className="space-y-8">
      <Header title="Dashboard" subtitle="Your Life Twin, at a glance" onMenuToggle={toggleSidebar} />

      {/* Row 1: Welcome / Profile / Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 items-center text-center justify-center min-h-[220px]">
          {profile?.photo ? (
            <img src={profile.photo} alt={profile.name} className="w-16 h-16 rounded-full object-cover ring-2 ring-border" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-bg-inset border border-border flex items-center justify-center">
              <LuUser size={24} className="text-text-muted" />
            </div>
          )}
          <h2 className="text-lg font-bold text-text-primary tracking-tight mt-4">
            Welcome, {firstName} 👋
          </h2>
          <p className="text-sm text-text-muted mt-1">{profile?.work || "Life Twin member"}</p>
          <Badge tone="success" className="mt-5">Premium Member</Badge>
        </Card>

        <Card className="lg:col-span-1 justify-center min-h-[220px]">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-5 text-center">Profile Summary</div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <LuCalendarDays size={18} className="text-primary mx-auto mb-2" />
              <div className="text-xl font-bold text-text-primary">{profile?.age || "--"}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">Years</div>
            </div>
            <div className="text-center border-x border-border">
              <LuRuler size={18} className="text-purple mx-auto mb-2" />
              <div className="text-xl font-bold text-text-primary">{profile?.height || "--"}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">cm</div>
            </div>
            <div className="text-center">
              <LuWeight size={18} className="text-cyan mx-auto mb-2" />
              <div className="text-xl font-bold text-text-primary">{profile?.weight || "--"}</div>
              <div className="text-[0.65rem] text-text-muted mt-0.5">kg</div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-1 justify-center min-h-[220px]">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-5 text-center">Quick Stats</div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary flex items-center gap-2"><LuFlame size={14} className="text-warning" /> Calorie Needs</span>
              <span className="text-sm font-bold text-text-primary">{calories ? `${calories} kcal` : "--"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary flex items-center gap-2"><LuTarget size={14} className="text-primary" /> BMI</span>
              <span className="text-sm font-bold text-text-primary">{bmi ? bmi.toFixed(1) : "--"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary flex items-center gap-2"><LuListTodo size={14} className="text-success" /> Tasks Pending</span>
              <span className="text-sm font-bold text-text-primary">{pendingTasks.length}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Row 2: Fitness / Finance / Todo overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card hover className="min-h-[340px]">
          <CardHeader icon={LuDumbbell} iconColor="purple" title="Fitness Overview" subtitle="This week" />
          <div className="relative w-40 h-40 mx-auto mb-6 flex-1 flex items-center justify-center">
            {workoutsTotal > 0 ? (
              <>
                <Doughnut data={fitnessChartData} options={{ plugins: { legend: { display: false } }, cutout: "72%" }} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-text-primary">{workoutsDone}/{workoutsTotal}</span>
                  <span className="text-[0.7rem] text-text-muted">Workouts</span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-text-muted text-center">No workout data yet</div>
            )}
          </div>
          <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/fitness")}>
            Open Fitness Tracker <LuArrowRight size={15} />
          </Button>
        </Card>

        <Card hover className="min-h-[340px]">
          <CardHeader icon={LuWallet} iconColor="success" title="Finance Overview" subtitle="This month" />
          <div className="relative w-40 h-40 mx-auto mb-6 flex-1 flex items-center justify-center">
            {totalIncome > 0 || totalExpense > 0 ? (
              <>
                <Doughnut data={financeChartData} options={{ plugins: { legend: { display: false } }, cutout: "72%" }} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-text-primary">${balance.toFixed(0)}</span>
                  <span className="text-[0.7rem] text-text-muted">Balance</span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-text-muted text-center">No finance data yet</div>
            )}
          </div>
          <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/finance")}>
            Open Finance Tracker <LuArrowRight size={15} />
          </Button>
        </Card>

        <Card hover className="min-h-[340px]">
          <CardHeader icon={LuListTodo} iconColor="primary" title="Todo Overview" subtitle="Tasks status" />
          <div className="relative w-40 h-40 mx-auto mb-6 flex-1 flex items-center justify-center">
            {tasksTotal > 0 ? (
              <>
                <Doughnut data={tasksChartData} options={{ plugins: { legend: { display: false } }, cutout: "72%" }} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-text-primary">{completedTasks.length}/{tasksTotal}</span>
                  <span className="text-[0.7rem] text-text-muted">Completed</span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-text-muted text-center">No tasks yet</div>
            )}
          </div>
          <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/todo")}>
            Open To-Do List <LuArrowRight size={15} />
          </Button>
        </Card>
      </div>

      {/* Row 3: Recent Activities / Weekly Progress / Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="min-h-[320px]">
          <CardHeader title="Recent Activities" subtitle="Latest updates" />
          {recentActivity.length === 0 ? (
            <p className="text-sm text-text-muted py-6 text-center flex-1 flex items-center justify-center">Nothing to show yet.</p>
          ) : (
            <div className="space-y-2.5 flex-1">
              {recentActivity.map((a) => {
                const tone = iconTone[a.color] || iconTone.primary;
                return (
                <div key={a.id} className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-bg-inset border border-border/60">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${tone.bg}`}>
                    <a.icon size={15} className={tone.text} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-text-primary truncate">{a.title}</div>
                    <div className="text-[0.65rem] text-text-muted truncate">{a.meta}</div>
                  </div>
                  <span className="text-xs font-semibold text-text-secondary shrink-0">{a.value}</span>
                </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="min-h-[320px]">
          <CardHeader title="Weekly Progress" subtitle="Workout completion" />
          <div className="h-48 flex-1">
            <Bar data={barData} options={barOptions} />
          </div>
        </Card>

        <Card className="min-h-[320px]">
          <CardHeader title="Quick Actions" subtitle="Jump right in" />
          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/todo")}>
              Add New Task <LuPlus size={16} />
            </Button>
            <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/finance")}>
              Log Transaction <LuPlus size={16} />
            </Button>
            <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/fitness")}>
              Update Workout <LuPlus size={16} />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}