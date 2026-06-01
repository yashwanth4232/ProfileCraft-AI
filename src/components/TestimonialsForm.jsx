import { useState } from 'react';
import Button from './Button';

const emptyTestimonial = {
  personName: '',
  role: '',
  company: '',
  text: '',
};

export default function TestimonialsForm({ testimonials, onAdd }) {
  const [form, setForm] = useState(emptyTestimonial);

  const updateField = (field, value) => {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  };

  const handleAdd = () => {
    const hasRequiredContent = form.personName.trim() && form.text.trim();
    if (!hasRequiredContent) return;

    onAdd({
      ...form,
      id: `${Date.now()}-${form.personName}`,
    });
    setForm(emptyTestimonial);
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-950">Testimonials</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Person Name</span>
          <input
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            value={form.personName}
            onChange={(event) => updateField('personName', event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Role</span>
          <input
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            value={form.role}
            onChange={(event) => updateField('role', event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Company</span>
          <input
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            value={form.company}
            onChange={(event) => updateField('company', event.target.value)}
          />
        </label>
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-semibold text-slate-700">Testimonial Text</span>
        <textarea
          className="mt-2 min-h-28 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          value={form.text}
          onChange={(event) => updateField('text', event.target.value)}
        />
      </label>
      <Button className="mt-5" onClick={handleAdd}>
        Add Testimonial
      </Button>

      {testimonials.length ? (
        <div className="mt-6 grid gap-3">
          {testimonials.map((testimonial) => (
            <article key={testimonial.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-950">{testimonial.personName}</p>
              <p className="text-sm text-slate-600">
                {[testimonial.role, testimonial.company].filter(Boolean).join(', ')}
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-700">{testimonial.text}</p>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
