import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import Header from "../components/layout/Header";
import { Card, CardHeader } from "../components/ui/Card";
import { Label, Input, Select } from "../components/ui/Field";
import Button from "../components/ui/Button";
import StatCard from "../components/ui/StatCard";
import ReceiptScannerModal from "../components/finance/ReceiptScannerModal";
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
  LuPlus,
  LuTrash2,
  LuWallet,
  LuTrendingUp,
  LuTrendingDown,
  LuPiggyBank,
  LuScanLine,
} from "react-icons/lu";

const paymentMethods = ["Cash", "Credit Card", "Debit Card", "Mobile Wallet", "Bank Transfer"];

ChartJS.register(ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

const categories = ["Food", "Bills", "Entertainment", "Transport", "Other"];

const categoryColors = {
  Food: "#f59e0b",
  Bills: "#3b82f6",
  Entertainment: "#8b5cf6",
  Transport: "#06b6d4",
  Other: "#94a3b8",
};

const chartTextColor = "#94a3b8";

export default function PersonalFinance() {
  const { toggleSidebar } = useOutletContext();
  const [uid, setUid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({ type: "expense", amount: "", category: "Food", description: "" });
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        const ref = doc(db, "finance", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists() && snap.data().transactions) {
          setTransactions(snap.data().transactions);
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
      await setDoc(doc(db, "finance", uid), { transactions: updated }, { merge: true });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const addTransaction = (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!amt || amt <= 0) return;
    const updated = [
      {
        id: Date.now(),
        type: form.type,
        amount: amt,
        category: form.type === "income" ? "Income" : form.category,
        description: form.description || (form.type === "income" ? "Income" : form.category),
        date: new Date().toISOString(),
      },
      ...transactions,
    ];
    setTransactions(updated);
    saveToFirestore(updated);
    setForm({ type: "expense", amount: "", category: "Food", description: "" });
  };

  const handleScannedExpense = (scannedTransaction) => {
    const updated = [scannedTransaction, ...transactions];
    setTransactions(updated);
    saveToFirestore(updated);
  };

  const removeTransaction = (id) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    saveToFirestore(updated);
  };

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.max((balance / totalIncome) * 100, 0) : 0;

  const expenseByCategory = categories
    .map((cat) => ({
      category: cat,
      total: transactions.filter((t) => t.type === "expense" && t.category === cat).reduce((s, t) => s + t.amount, 0),
    }))
    .filter((c) => c.total > 0);

  const chartData = {
    labels: expenseByCategory.map((c) => c.category),
    datasets: [{
      data: expenseByCategory.map((c) => c.total),
      backgroundColor: expenseByCategory.map((c) => categoryColors[c.category]),
      borderWidth: 0,
    }],
  };

  const compareData = {
    labels: ["Income", "Expenses"],
    datasets: [{
      data: [totalIncome, totalExpense],
      backgroundColor: ["#10b981", "#ef4444"],
      borderRadius: 8,
      maxBarThickness: 64,
    }],
  };
  const compareOptions = {
    plugins: { legend: { display: false } },
    indexAxis: "y",
    scales: {
      x: { grid: { color: "#1f2937" }, ticks: { color: chartTextColor } },
      y: { grid: { display: false }, ticks: { color: chartTextColor, font: { size: 13, weight: "600" } } },
    },
    maintainAspectRatio: false,
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <Header title="Personal Finance" subtitle="Manage your finances" onMenuToggle={toggleSidebar} />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => <div key={i} className="card p-6 h-32 animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Header title="Personal Finance" subtitle="Manage your finances" onMenuToggle={toggleSidebar} />

      {/* Top: Balance / Income / Expenses / Savings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={LuWallet} iconColor="primary" label="Balance" value={`$${balance.toFixed(2)}`} />
        <StatCard icon={LuTrendingUp} iconColor="success" label="Total Income" value={`$${totalIncome.toFixed(2)}`} />
        <StatCard icon={LuTrendingDown} iconColor="danger" label="Total Expenses" value={`$${totalExpense.toFixed(2)}`} />
        <StatCard icon={LuPiggyBank} iconColor="purple" label="Savings Rate" value={`${savingsRate.toFixed(0)}%`} />
      </div>

      {/* Middle: Add Transaction / Expense Chart + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="min-h-[480px]">
          <CardHeader
            icon={LuPlus}
            iconColor="primary"
            title="Add Transaction"
            subtitle="New entry"
            centered={false}
            action={
              <Button type="button" variant="secondary" size="sm" onClick={() => setScannerOpen(true)}>
                <LuScanLine size={15} /> Scan Receipt
              </Button>
            }
          />
          <form onSubmit={addTransaction} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setForm({ ...form, type: "expense" })}
                className={`h-10 rounded-lg text-sm font-semibold cursor-pointer border transition-colors duration-150 ${
                  form.type === "expense" ? "bg-danger text-white border-danger" : "border-border text-text-secondary hover:border-border-hover"
                }`}>
                Expense
              </button>
              <button type="button" onClick={() => setForm({ ...form, type: "income" })}
                className={`h-10 rounded-lg text-sm font-semibold cursor-pointer border transition-colors duration-150 ${
                  form.type === "income" ? "bg-success text-white border-success" : "border-border text-text-secondary hover:border-border-hover"
                }`}>
                Income
              </button>
            </div>

            <div>
              <Label>Amount ($)</Label>
              <Input type="number" step="0.01" placeholder="e.g. 50" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>

            {form.type === "expense" && (
              <div>
                <Label>Category</Label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </Select>
              </div>
            )}

            <div>
              <Label>Description (Optional)</Label>
              <Input placeholder="e.g. Grocery shopping" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <Button type="submit" className="w-full">Add Transaction</Button>
            {saving && <p className="text-xs text-text-faint text-center">Saving...</p>}
          </form>
        </Card>

        <Card className="min-h-[480px]">
          <CardHeader title="Expense Breakdown" subtitle="By category" />
          {expenseByCategory.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-text-muted py-10 text-center">
              No expenses recorded yet
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-[180px] h-[180px] mb-5">
                <Doughnut data={chartData} options={{ plugins: { legend: { display: false } }, cutout: "68%" }} />
              </div>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                {expenseByCategory.map((c) => (
                  <div key={c.category} className="flex items-center gap-1.5 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: categoryColors[c.category] }} />
                    <span className="text-text-secondary">{c.category} {((c.total / totalExpense) * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="min-h-[480px]">
          <CardHeader title="Recent Transactions" subtitle={`${transactions.length} total`} />
          {transactions.length === 0 ? (
            <p className="text-sm text-text-muted py-10 text-center">No transactions yet</p>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {transactions.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-3 h-14 rounded-lg bg-bg-inset border border-border/60">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.type === "income" ? "bg-success/12 text-success" : "bg-danger/12 text-danger"}`}>
                    {t.type === "income" ? <LuTrendingUp size={14} /> : <LuTrendingDown size={14} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-text-primary truncate">{t.description}</div>
                    <div className="text-[0.65rem] text-text-muted truncate">{t.category} · {new Date(t.date).toLocaleDateString()}</div>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${t.type === "income" ? "text-success" : "text-danger"}`}>
                    {t.type === "income" ? "+" : "-"}${t.amount.toFixed(2)}
                  </span>
                  <button onClick={() => removeTransaction(t.id)} className="text-text-faint hover:text-danger cursor-pointer bg-transparent border-none shrink-0">
                    <LuTrash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom: Income vs Expense */}
      <Card>
        <CardHeader title="Income vs Expenses" subtitle="Overview" />
        <div className="h-36">
          <Bar data={compareData} options={compareOptions} />
        </div>
      </Card>

      <ReceiptScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        categories={categories}
        paymentMethods={paymentMethods}
        onSave={handleScannedExpense}
      />
    </div>
  );
}
