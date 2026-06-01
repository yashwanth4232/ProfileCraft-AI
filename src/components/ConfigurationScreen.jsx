import React from 'react';

export default function ConfigurationScreen({ missingVariables }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
      <section className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase text-emerald-700">Configuration Required</p>
        <h1 className="mt-3 text-3xl font-bold tracking-normal">ProfileCraft AI needs Firebase settings.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Create a project root `.env` file from `.env.example`, fill in your Firebase web app values, then restart the Vite dev server.
        </p>
        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <p className="text-sm font-bold text-slate-700">Missing variables</p>
          <ul className="mt-3 grid gap-2 text-sm font-semibold text-red-700">
            {missingVariables.map((variable) => (
              <li key={variable}>{variable}</li>
            ))}
          </ul>
        </div>
        <pre className="mt-5 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
{`cp .env.example .env
npm run dev`}
        </pre>
      </section>
    </main>
  );
}
