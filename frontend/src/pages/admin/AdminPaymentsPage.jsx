import React, { useState, useEffect } from 'react';
import { CreditCard, Loader2 } from 'lucide-react';
import { api } from '../../services/api';

const AdminPaymentsPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        const res = await api.admin.getPayments();
        if (res.success) setPayments(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">Payment Logs & Gateway Attempts</h1>
        <p className="text-xs text-slate-500 mt-0.5">Audit 1:M payment attempts, transaction references, and settlement statuses</p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Payment ID</th>
                <th className="py-3.5 px-4">Booking</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Gateway Reference</th>
                <th className="py-3.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-brand-600 mb-2" />
                    <span>Loading payment attempts...</span>
                  </td>
                </tr>
              ) : payments.length > 0 ? (
                payments.map((p) => (
                  <tr key={p.payment_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-mono font-bold text-navy-900">
                      PAY#{p.payment_id}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-brand-600">
                      THB{p.booking_id.toString().padStart(6, '0')}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{p.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{p.customer_email}</p>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-navy-900">₹{Math.round(p.amount)}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{p.payment_method}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 truncate max-w-[160px]">
                      {p.transaction_reference || p.razorpay_order_id || 'N/A'}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        p.payment_status === 'SUCCESS'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : p.payment_status === 'REFUNDED'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {p.payment_status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    No payment attempts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPaymentsPage;
