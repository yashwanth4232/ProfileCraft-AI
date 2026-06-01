export default function DownloadInstructions({ visible }) {
  if (!visible) return null;

  return (
    <section className="border-b border-slate-200 bg-white px-5 py-5">
      <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-5">
          <h2 className="font-bold text-slate-950">Run Locally</h2>
          <pre className="mt-3 overflow-auto rounded-lg bg-slate-950 p-4 text-sm text-slate-100">{`npm install
npm run dev`}</pre>
          <p className="mt-3 text-sm text-slate-600">Portfolio available at: http://localhost:5173</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-5">
          <h2 className="font-bold text-slate-950">Docker Support</h2>
          <pre className="mt-3 overflow-auto rounded-lg bg-slate-950 p-4 text-sm text-slate-100">{`docker build -t portfolio .
docker run -p 3000:3000 portfolio`}</pre>
          <p className="mt-3 text-sm text-slate-600">Portfolio available at: http://localhost:3000</p>
        </div>
      </div>
    </section>
  );
}
