import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { UserData } from '../types';
import { CheckCircle, XCircle, Shield, User, Clock, MoreHorizontal, Search, Lock } from 'lucide-react';

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, active
  const [search, setSearch] = useState('');

  // Fetch Users
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const userList: UserData[] = [];
      querySnapshot.forEach((doc) => {
        // Gabungkan ID dokumen dengan data
        userList.push({ uid: doc.id, ...doc.data() } as UserData);
      });
      setUsers(userList);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Actions
  const handleUpdateStatus = async (uid: string, newStatus: 'active' | 'blocked') => {
    try {
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, { status: newStatus });
      
      // Update UI Optimistically
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, status: newStatus } : u));
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Gagal memperbarui status pengguna.");
    }
  };

  const filteredUsers = users.filter(user => {
      const matchesSearch = user.email.toLowerCase().includes(search.toLowerCase()) || 
                            user.displayName?.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'all' || user.status === filter;
      return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (status: string) => {
      switch(status) {
          case 'active': 
            return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><CheckCircle size={12}/> Aktif</span>;
          case 'pending': 
            return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700"><Clock size={12}/> Menunggu</span>;
          case 'blocked': 
            return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700"><Lock size={12}/> Diblokir</span>;
          default: return null;
      }
  };

  return (
    <div className="p-8 space-y-6 animate-fade-in max-w-7xl mx-auto">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <Shield className="text-blue-600" size={24} />
             <h2 className="text-2xl font-bold text-gray-800">Kelola Pengguna</h2>
           </div>
           <p className="text-gray-500 text-sm">Setujui pendaftar baru atau kelola akses pengguna yang ada.</p>
        </div>
        <div className="flex gap-2">
            <button onClick={fetchUsers} className="text-sm text-blue-600 hover:underline">Refresh Data</button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between gap-4">
          {/* Tabs */}
          <div className="flex bg-gray-100 p-1 rounded-lg">
              {['all', 'pending', 'active'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filter === f ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                      {f === 'all' ? 'Semua' : f === 'pending' ? 'Perlu Persetujuan' : 'Aktif'}
                  </button>
              ))}
          </div>
          
          {/* Search */}
          <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Cari email atau nama..." 
                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-64"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
          </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
            <div className="p-12 flex justify-center">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
        ) : (
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold">
                        <tr>
                            <th className="px-6 py-4">Pengguna</th>
                            <th className="px-6 py-4">Role</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm">
                        {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                            <tr key={user.uid} className="hover:bg-gray-50/50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        {user.photoURL ? (
                                            <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full bg-gray-200" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                                {user.displayName?.charAt(0) || "U"}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-bold text-gray-900">{user.displayName || "Tanpa Nama"}</p>
                                            <p className="text-gray-500 text-xs">{user.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="capitalize text-gray-700 bg-gray-100 px-2 py-1 rounded text-xs border border-gray-200">
                                        {user.role || 'Teacher'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    {getStatusBadge(user.status)}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        {user.status !== 'active' && (
                                            <button 
                                                onClick={() => handleUpdateStatus(user.uid, 'active')}
                                                className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm"
                                            >
                                                Setujui
                                            </button>
                                        )}
                                        {user.status === 'active' && (
                                            <button 
                                                onClick={() => handleUpdateStatus(user.uid, 'blocked')}
                                                className="text-gray-400 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                                            >
                                                Blokir
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={4} className="p-8 text-center text-gray-500">Tidak ada pengguna ditemukan.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}
      </div>
    </div>
  );
};

export default UserManagement;