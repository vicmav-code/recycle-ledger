
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { ReceiptItem } from '../types';

interface DashboardProps {
  data: ReceiptItem[];
}

const Dashboard: React.FC<DashboardProps> = ({ data }) => {
  const categoryData = React.useMemo(() => {
    const map: Record<string, number> = {};
    data.forEach(item => {
      map[item.category] = (map[item.category] || 0) + item.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data]);

  const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const totalEarnings = data.reduce((sum, item) => sum + item.amount, 0);
  const totalWeight = data.reduce((sum, item) => sum + item.net, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Metrics */}
      <div className="flex flex-col gap-6 md:col-span-1 min-w-0">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-medium mb-1">Total Payout</p>
          <p className="text-4xl font-bold text-slate-900">${totalEarnings.toFixed(2)}</p>
          <div className="mt-2 text-xs text-green-600 font-bold bg-green-50 w-fit px-2 py-1 rounded">
            +12.5% from last month
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-medium mb-1">Total Net Weight</p>
          <p className="text-4xl font-bold text-slate-900">{totalWeight.toFixed(2)} <span className="text-lg text-slate-400">lbs</span></p>
        </div>
      </div>

      {/* Charts */}
      {/* Added min-w-0 to ensure grid items don't overflow and break Recharts calculations */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-1 min-w-0">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">By Category</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
            <PieChart>
              <Pie
                data={categoryData}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-1 min-w-0">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Earnings History</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
              <Tooltip cursor={{fill: '#f8fafc'}} formatter={(value: number) => `$${value.toFixed(2)}`} />
              <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
