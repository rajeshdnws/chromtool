export function Widget({ title, value, color }: { title: string, value: string | number, color: 'blue' | 'indigo' | 'emerald' | 'slate' | 'orange' | 'red' }) {
  const colors: Record<string, string> = {
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    indigo: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    slate: 'text-slate-600 bg-slate-50 border-slate-200',
    orange: 'text-orange-600 bg-orange-50 border-orange-100',
    red: 'text-red-600 bg-red-50 border-red-100',
  };
  
  return (
    <div className={`p-6 rounded-2xl border ${colors[color] || colors.slate} flex flex-col justify-center`}>
      <span className="text-sm font-bold uppercase tracking-wider opacity-70 mb-2">{title}</span>
      <span className="text-4xl font-black">{value}</span>
    </div>
  );
}
