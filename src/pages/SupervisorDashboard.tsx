import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useSessionStore, User } from '../useSessionStore';
import { useNavigate } from 'react-router-dom';
import { useGlobalDate } from '../store-date';
import { Eye, FileCode2, Clock, Users } from 'lucide-react';
import { format } from 'date-fns';

// Ensure mock users exist
async function seedUsers() {
  const count = await db.users.count();
  if (count === 0) {
    await db.users.bulkPut([
      { id: 'agent-1', first_name: 'John', last_name: 'Doe', role: 'agent', supervisor_id: 'sup-1' },
      { id: 'agent-2', first_name: 'Jane', last_name: 'Smith', role: 'agent', supervisor_id: 'sup-1' },
      { id: 'agent-3', first_name: 'Bob', last_name: 'Johnson', role: 'agent', supervisor_id: 'sup-1' },
    ]);
  }
}

export default function SupervisorDashboard() {
  const navigate = useNavigate();
  const { currentUser, setActiveAgent } = useSessionStore();
  const [globalDate] = useGlobalDate();

  useEffect(() => {
    if (currentUser.role !== 'supervisor') {
      navigate('/');
    }
    seedUsers();
  }, [currentUser.role, navigate]);

  const agents = useLiveQuery(() => db.users.where('supervisor_id').equals(currentUser.id).toArray()) || [];
  
  // Get call counts per agent for today
  const callCounts = useLiveQuery(async () => {
    const counts: Record<string, number> = {};
    if (agents.length === 0) return counts;
    
    for (const agent of agents) {
      const calls = await db.calls.where({ date: globalDate, agent_id: agent.id }).toArray();
      counts[agent.id] = calls.length;
    }
    return counts;
  }, [globalDate, agents.length]) || {};

  const auditLogs = useLiveQuery(() => db.audit_logs.orderBy('id').reverse().limit(50).toArray()) || [];

  const handleEvaluate = (agent: User) => {
    setActiveAgent(agent);
    navigate('/');
  };

  return (
    <div className="flex-1 overflow-auto bg-zinc-900 text-zinc-100 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <header>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Team Dashboard</h1>
          <p className="text-zinc-400">Monitor live agent metrics and start evaluation sessions.</p>
        </header>

        <section>
          <h2 className="text-sm font-bold text-emerald-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Users className="w-4 h-4" /> Team Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {agents.map(agent => (
              <div key={agent.id} className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-neumo flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg">{agent.first_name} {agent.last_name}</h3>
                    <p className="text-zinc-500 text-sm">Role: Agent</p>
                  </div>
                  <div className="bg-zinc-800 rounded-lg p-2 text-center border border-white/5">
                    <p className="text-xs text-zinc-400 uppercase">Actions</p>
                    <p className="text-xl font-bold text-white">{callCounts[agent.id] || 0}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleEvaluate(agent as User)}
                  className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Evaluate Agent
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold text-blue-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Live Audit Log Feed
          </h2>
          <div className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 shadow-neumo overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-black/20 text-zinc-400 uppercase text-xs border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4">Timestamp (Local)</th>
                    <th className="px-6 py-4">Operator</th>
                    <th className="px-6 py-4">Target Employee</th>
                    <th className="px-6 py-4">Action Type</th>
                    <th className="px-6 py-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">No audit logs available.</td>
                    </tr>
                  ) : (
                     auditLogs.map((log, idx) => (
                      <tr key={log.id || idx} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-3 text-zinc-400">{format(new Date(log.timestamp), 'MMM d, yyyy HH:mm:ss')}</td>
                        <td className="px-6 py-3 font-medium">{log.operator_id}</td>
                        <td className="px-6 py-3 text-zinc-300">{log.target_employee_id}</td>
                        <td className="px-6 py-3">
                           <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                             log.action_type === 'INSERT' ? 'bg-emerald-500/20 text-emerald-400' :
                             log.action_type === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                             'bg-orange-500/20 text-orange-400'
                           }`}>
                             {log.action_type}
                           </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button 
                            className="bg-black/30 hover:bg-black/50 border border-white/10 rounded px-3 py-1 flex items-center gap-2 ml-auto text-xs text-white transition-colors"
                            onClick={() => alert(`Diff:\nOld: ${log.old_data}\nNew: ${log.new_data}`)}
                          >
                            <FileCode2 className="w-3 h-3" /> View Diff
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
