"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readApiError } from "@/lib/client-api";

const dayOptions = [
  ["0", "Sun"],
  ["1", "Mon"],
  ["2", "Tue"],
  ["3", "Wed"],
  ["4", "Thu"],
  ["5", "Fri"],
  ["6", "Sat"],
];

type MedicineForm = {
  id?: string;
  name: string;
  dosage: string;
  instructions: string;
  startDate: string;
  endDate: string;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
  times: string[];
  daysOfWeek: string[];
};

type PrescriptionFormData = {
  id?: string;
  title: string;
  doctorName: string;
  issuedAt: string;
  startDate: string;
  endDate: string;
  notes: string;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  medications: MedicineForm[];
};

const emptyMedicine = (): MedicineForm => ({
  name: "",
  dosage: "",
  instructions: "",
  startDate: "",
  endDate: "",
  status: "ACTIVE",
  times: [""],
  daysOfWeek: [],
});

export function PrescriptionForm({
  initialData,
}: {
  initialData?: PrescriptionFormData;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [medicines, setMedicines] = useState<MedicineForm[]>(
    initialData?.medications.length ? initialData.medications : [emptyMedicine()],
  );

  function updateMedicine(index: number, values: Partial<MedicineForm>) {
    setMedicines((current) =>
      current.map((medicine, itemIndex) =>
        itemIndex === index ? { ...medicine, ...values } : medicine,
      ),
    );
  }

  function updateMedicineTime(index: number, timeIndex: number, value: string) {
    setMedicines((current) =>
      current.map((medicine, itemIndex) =>
        itemIndex === index
          ? {
              ...medicine,
              times: medicine.times.map((time, currentTimeIndex) =>
                currentTimeIndex === timeIndex ? value : time,
              ),
            }
          : medicine,
      ),
    );
  }

  function addMedicineTime(index: number) {
    updateMedicine(index, { times: [...medicines[index].times, ""] });
  }

  function removeMedicine(index: number) {
    setMedicines((current) =>
      current.length === 1
        ? current
        : current.map((medicine, itemIndex) =>
            itemIndex === index ? { ...medicine, status: "ARCHIVED" } : medicine,
          ),
    );
  }

  function activeMedicines() {
    return medicines.filter((medicine) => medicine.status !== "ARCHIVED");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    const form = new FormData(event.currentTarget);
    const payload = {
      title: String(form.get("title") ?? ""),
      doctorName: String(form.get("doctorName") ?? "") || undefined,
      issuedAt: String(form.get("issuedAt") ?? "") || undefined,
      startDate: String(form.get("startDate") ?? ""),
      endDate: String(form.get("endDate") ?? "") || undefined,
      notes: String(form.get("notes") ?? "") || undefined,
      status: initialData ? String(form.get("status")) : undefined,
      medications: activeMedicines().map((medicine) => ({
        id: medicine.id,
        name: medicine.name,
        dosage: medicine.dosage,
        instructions: medicine.instructions || undefined,
        startDate: medicine.startDate || undefined,
        endDate: medicine.endDate || undefined,
        status: medicine.status,
        times: medicine.times.map((time) => time.trim()).filter(Boolean),
        daysOfWeek: medicine.daysOfWeek.map(Number),
      })),
    };

    let response: Response;
    try {
      if (initialData?.id) {
        response = await fetch(`/api/prescriptions/${initialData.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        form.set("medications", JSON.stringify(payload.medications));
        response = await fetch("/api/prescriptions", {
          method: "POST",
          body: form,
        });
      }
    } catch {
      setError("Prescription saving is temporarily unavailable");
      setSaving(false);
      return;
    }

    setSaving(false);
    if (!response.ok) {
      setError(await readApiError(response, "Failed to save prescription"));
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <section className="grid gap-4" aria-label="Prescription details">
        <Input
          id="title"
          name="title"
          label="Prescription title"
          defaultValue={initialData?.title ?? ""}
          required
        />
        <Input
          id="doctorName"
          name="doctorName"
          label="Doctor name (optional)"
          defaultValue={initialData?.doctorName ?? ""}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            id="issuedAt"
            name="issuedAt"
            type="date"
            label="Issued date"
            defaultValue={initialData?.issuedAt ?? ""}
          />
          <Input
            id="startDate"
            name="startDate"
            type="date"
            label="Start date"
            defaultValue={initialData?.startDate ?? ""}
            required
          />
          <Input
            id="endDate"
            name="endDate"
            type="date"
            label="End date"
            defaultValue={initialData?.endDate ?? ""}
          />
        </div>
        {initialData && (
          <div className="flex flex-col gap-2">
            <label htmlFor="status" className="text-lg font-semibold">
              Prescription status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={initialData.status}
              className="min-h-[52px] rounded-lg border border-[var(--color-border)] bg-white px-4 text-xl"
            >
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        )}
        {!initialData && (
          <div className="flex flex-col gap-2">
            <label htmlFor="prescriptionFile" className="text-lg font-semibold">
              Upload prescription
            </label>
            <input
              id="prescriptionFile"
              name="prescriptionFile"
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="rounded-lg border border-[var(--color-border)] bg-white px-4 py-3 text-lg"
            />
          </div>
        )}
      </section>

      <section className="grid gap-4" aria-label="Medicine details">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Medicines</h2>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setMedicines((current) => [...current, emptyMedicine()])}
          >
            Add medicine
          </Button>
        </div>

        {medicines.map((medicine, index) => {
          if (medicine.status === "ARCHIVED") return null;
          return (
            <div
              key={medicine.id ?? index}
              className="grid gap-4 rounded-lg border border-[var(--color-border)] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold">Medicine {index + 1}</h3>
                {medicines.length > 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => removeMedicine(index)}
                  >
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id={`medicine-${index}-name`}
                  label="Medicine name"
                  value={medicine.name}
                  onChange={(event) => updateMedicine(index, { name: event.target.value })}
                  required
                />
                <Input
                  id={`medicine-${index}-dosage`}
                  label="Dosage"
                  placeholder="Example: 1 tablet, 500 mg"
                  value={medicine.dosage}
                  onChange={(event) =>
                    updateMedicine(index, { dosage: event.target.value })
                  }
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  id={`medicine-${index}-start`}
                  type="date"
                  label="Medicine start"
                  value={medicine.startDate}
                  onChange={(event) =>
                    updateMedicine(index, { startDate: event.target.value })
                  }
                />
                <Input
                  id={`medicine-${index}-end`}
                  type="date"
                  label="Medicine end"
                  value={medicine.endDate}
                  onChange={(event) =>
                    updateMedicine(index, { endDate: event.target.value })
                  }
                />
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor={`medicine-${index}-status`}
                    className="text-lg font-semibold"
                  >
                    Status
                  </label>
                  <select
                    id={`medicine-${index}-status`}
                    value={medicine.status}
                    onChange={(event) =>
                      updateMedicine(index, {
                        status: event.target.value as MedicineForm["status"],
                      })
                    }
                    className="min-h-[52px] rounded-lg border border-[var(--color-border)] bg-white px-4 text-xl"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="PAUSED">Paused</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3">
                <p className="text-lg font-semibold">Dose times</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {medicine.times.map((time, timeIndex) => (
                    <Input
                      key={timeIndex}
                      id={`medicine-${index}-time-${timeIndex}`}
                      type="time"
                      label={`Time ${timeIndex + 1}`}
                      value={time}
                      onChange={(event) =>
                        updateMedicineTime(index, timeIndex, event.target.value)
                      }
                      required={timeIndex === 0}
                    />
                  ))}
                </div>
                {medicine.times.length < 8 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => addMedicineTime(index)}
                  >
                    Add time
                  </Button>
                )}
              </div>

              <fieldset className="grid gap-3">
                <legend className="text-lg font-semibold">
                  Days to take medicine
                </legend>
                <div className="flex flex-wrap gap-3">
                  {dayOptions.map(([value, label]) => (
                    <label
                      key={value}
                      className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-4 text-lg"
                    >
                      <input
                        type="checkbox"
                        checked={medicine.daysOfWeek.includes(value)}
                        onChange={(event) => {
                          const selected = event.target.checked
                            ? [...medicine.daysOfWeek, value]
                            : medicine.daysOfWeek.filter((day) => day !== value);
                          updateMedicine(index, { daysOfWeek: selected });
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="text-base text-[var(--color-muted)]">
                  Leave all days unchecked for every day.
                </p>
              </fieldset>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor={`medicine-${index}-instructions`}
                  className="text-lg font-semibold"
                >
                  Doctor instructions
                </label>
                <textarea
                  id={`medicine-${index}-instructions`}
                  value={medicine.instructions}
                  onChange={(event) =>
                    updateMedicine(index, { instructions: event.target.value })
                  }
                  rows={3}
                  className="rounded-lg border border-[var(--color-border)] bg-white px-4 py-3 text-lg"
                />
              </div>
            </div>
          );
        })}

        <div className="flex flex-col gap-2">
          <label htmlFor="notes" className="text-lg font-semibold">
            Prescription notes
          </label>
          <textarea
            id="notes"
            name="notes"
            defaultValue={initialData?.notes ?? ""}
            rows={3}
            className="rounded-lg border border-[var(--color-border)] bg-white px-4 py-3 text-lg"
          />
        </div>
      </section>

      {error && (
        <p className="text-lg font-semibold text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : initialData ? "Save changes" : "Save prescription"}
      </Button>
    </form>
  );
}
