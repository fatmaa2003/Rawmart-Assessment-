import { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:5000";

function App() {
  const [page, setPage] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");

  const loadTasks = async () => {
    try {
      const res = await axios.get(API + "/tasks", { headers: { Authorization: "Bearer " + token } });
      setTasks(res.data);
    } catch (err) { console.log(err); }
  };

  useEffect(() => { if (token) { loadTasks(); setPage("tasks"); } }, [token]);

  const register = async () => {
    try { await axios.post(API + "/register", { name, email, password }); alert("Registered! Please login."); setPage("login"); }
    catch (err) { alert(err.response?.data?.message || "Error"); }
  };

  const login = async () => {
    try { const res = await axios.post(API + "/login", { email, password }); localStorage.setItem("token", res.data.token); setToken(res.data.token); }
    catch (err) { alert(err.response?.data?.message || "Error"); }
  };

  const logout = () => { localStorage.removeItem("token"); setToken(null); setTasks([]); setPage("login"); };
  const addTask = async () => { if (!title) return alert("Title required"); await axios.post(API + "/tasks", { title }, { headers: { Authorization: "Bearer " + token } }); setTitle(""); loadTasks(); };
  const updateTask = async (id, status) => { await axios.put(API + `/tasks/${id}`, { status }, { headers: { Authorization: "Bearer " + token } }); loadTasks(); };
  const deleteTask = async (id) => { await axios.delete(API + `/tasks/${id}`, { headers: { Authorization: "Bearer " + token } }); loadTasks(); };

  if (page === "register") return (
    <div style={{ padding: 20 }}>
      <h2>Register</h2>
      <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} /><br /><br />
      <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><br /><br />
      <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /><br /><br />
      <button onClick={register}>Register</button>
      <p>Already have account? <span style={{ color:"blue", cursor:"pointer" }} onClick={()=>setPage("login")}>Login</span></p>
    </div>
  );

  if (page === "login") return (
    <div style={{ padding: 20 }}>
      <h2>Login</h2>
      <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} /><br /><br />
      <input type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} /><br /><br />
      <button onClick={login}>Login</button>
      <p>Don't have account? <span style={{ color:"blue", cursor:"pointer" }} onClick={()=>setPage("register")}>Register</span></p>
    </div>
  );

  return (
    <div style={{ padding: 20 }}>
      <h2>Tasks</h2>
      <button onClick={logout}>Logout</button><br /><br />
      <input placeholder="Task title" value={title} onChange={e=>setTitle(e.target.value)} />
      <button onClick={addTask}>Add Task</button>
      <ul>
        {tasks.map(task => (
          <li key={task.id}>
            <b>{task.title}</b> - {task.status} 
            <button onClick={()=>updateTask(task.id,"pending")}>Pending</button>
            <button onClick={()=>updateTask(task.id,"in_progress")}>In Progress</button>
            <button onClick={()=>updateTask(task.id,"done")}>Done</button>
            <button onClick={()=>deleteTask(task.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
