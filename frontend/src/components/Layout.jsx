import Sidebar from "./Sidebar";

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen" style={{ background: "var(--rs-cream)" }}>
      <Sidebar />
      {/* Main content — offset by sidebar width */}
      <div className="flex-1 ml-64 min-h-screen">
        <div className="page-enter">
          {children}
        </div>
      </div>
    </div>
  );
}
