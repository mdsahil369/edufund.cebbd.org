"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  GraduationCap,
  Heart,
  Info,
  Landmark,
  Loader2,
  LockKeyhole,
  Phone,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { StudentAvatar } from "@/components/students/student-avatar";
import { FundingProgress } from "@/components/students/funding-progress";
import { StatusPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useDemoData } from "@/lib/store/demo-store";
import type {
  Donation,
  DonationType,
  FundingSummary,
  PublicStudent,
} from "@/types";
import {
  cn,
  donationTypeLabels,
  formatDate,
  paymentMethodLabels,
} from "@/lib/utils";
import { MIN_ONE_TIME_BDT } from "@/lib/currency";
import { useCurrency } from "@/lib/use-currency";

const supportTypes: {
  value: DonationType;
  label: string;
  short: string;
  icon: typeof Heart;
}[] = [
  { value: "one-time", label: "One-time donation", short: "One-time", icon: Heart },
  { value: "monthly", label: "Monthly sponsorship", short: "Monthly", icon: CalendarClock },
  { value: "semester", label: "Semester sponsorship", short: "Semester", icon: CalendarDays },
  {
    value: "full-scholarship",
    label: "Full remaining need",
    short: "Full need",
    icon: GraduationCap,
  },
];

type WizardMethod = "bkash" | "bank-transfer" | "nagad";

const methods: {
  value: WizardMethod;
  label: string;
  icon: typeof Landmark;
}[] = [
  { value: "bkash", label: "bKash", icon: Smartphone },
  { value: "nagad", label: "Nagad", icon: Smartphone },
  { value: "bank-transfer", label: "Bank transfer", icon: Landmark },
];

const validTypes: DonationType[] = [
  "one-time",
  "monthly",
  "semester",
  "full-scholarship",
];

const donationFormSchema = z.object({
  method: z.enum(["bkash", "nagad", "bank-transfer"]),
  transactionId: z
    .string()
    .trim()
    .min(6, "Enter the transaction ID from your payment receipt.")
    .max(80, "Transaction ID is too long."),
  senderReference: z
    .string()
    .trim()
    .min(4, "Enter the sender number or account reference.")
    .max(80, "Reference is too long."),
  amount: z
    .number({ message: "Enter a valid amount." })
    .min(100, "Enter a valid amount."),
  paymentDate: z.string().min(1, "Select the date you made the payment."),
  message: z
    .string()
    .max(500, "Please keep your message under 500 characters.")
    .optional(),
});

type DonationFormValues = z.infer<typeof donationFormSchema>;

interface DonationWizardProps {
  student: PublicStudent;
  funding: FundingSummary;
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied.`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please select the text manually.");
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5">
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-slate-muted">{label}</p>
        <p className="truncate text-[12.5px] font-semibold text-ink">{value}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={copy}
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <Check className="size-3.5 text-brand" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </Button>
    </div>
  );
}

function SectionTitle({
  step,
  title,
  hint,
}: {
  step: number;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[14px] font-bold text-navy">
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
          {step}
        </span>
        {title}
      </h2>
      {hint ? (
        <p className="text-[11px] text-slate-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function DonationWizard({ student, funding }: DonationWizardProps) {
  const searchParams = useSearchParams();
  const { session, hydrated, submitDonation, paymentSettings } = useDemoData();
  const { format, currency, rate, toBdtFromDisplay, toDisplayFromBdt } =
    useCurrency();

  const internationalSteps = paymentSettings.international ?? [];
  const paymentInstructions = paymentSettings.instructions ?? [];
  const whatsappContact = paymentSettings.whatsapp ?? { name: "", number: "" };

  const remaining = Math.max(0, funding.remaining);
  const fullyFunded = funding.required > 0 && remaining <= 0;

  // Default: monthly sponsorship with the first tier selected ($17).
  const initialType = useMemo(() => {
    const value = searchParams.get("type");
    return validTypes.includes(value as DonationType)
      ? (value as DonationType)
      : "monthly";
  }, [searchParams]);

  const monthlyOptions = useMemo(() => {
    const options = (student.supportPlans.monthlyOptions ?? []).filter(
      (value) => Number.isFinite(value) && value > 0,
    );
    return options.length > 0
      ? options
      : [student.supportPlans.monthly || 2100];
  }, [student.supportPlans.monthlyOptions, student.supportPlans.monthly]);

  const semesterOptions = useMemo(() => {
    const options = (student.supportPlans.semesterOptions ?? []).filter(
      (value) => Number.isFinite(value) && value > 0,
    );
    if (options.length > 0) return options;
    const base = student.supportPlans.semester || 7000;
    return [base, base * 2];
  }, [student.supportPlans.semesterOptions, student.supportPlans.semester]);

  const initialAmount = useMemo(() => {
    if (initialType === "one-time") {
      return 0;
    }
    if (initialType === "monthly") {
      return monthlyOptions[0];
    }
    if (initialType === "semester") {
      return semesterOptions[0];
    }
    return remaining > 0 ? remaining : student.supportPlans.fullScholarship;
  }, [
    initialType,
    monthlyOptions,
    semesterOptions,
    remaining,
    student.supportPlans.fullScholarship,
  ]);

  const [type, setType] = useState<DonationType>(initialType);
  const [amount, setAmount] = useState<number>(initialAmount);
  const [submitted, setSubmitted] = useState<Donation | null>(null);

  // The payment date cannot be in the future. Computed once per mount.
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const form = useForm<DonationFormValues>({
    resolver: zodResolver(donationFormSchema),
    defaultValues: {
      method: "bkash",
      transactionId: "",
      senderReference: "",
      amount: initialAmount,
      paymentDate: today,
      message: "",
    },
  });

  const selectedMethod = form.watch("method");

  useEffect(() => {
    if (type === "one-time") {
      setAmount(0);
    } else if (type === "monthly") {
      setAmount(monthlyOptions[0]);
    } else if (type === "semester") {
      setAmount(semesterOptions[0]);
    } else {
      setAmount(remaining > 0 ? remaining : student.supportPlans.fullScholarship);
    }
  }, [
    type,
    monthlyOptions,
    semesterOptions,
    remaining,
    student.supportPlans.fullScholarship,
  ]);

  useEffect(() => {
    form.setValue("amount", amount);
  }, [amount, form]);

  // The one-time minimum in the active currency ($8 at the default rate).
  const minDisplay =
    currency === "USD"
      ? Math.max(1, Math.round(MIN_ONE_TIME_BDT / rate))
      : MIN_ONE_TIME_BDT;
  const amountTooHigh = remaining > 0 && amount > remaining;
  const amountTooLow =
    type === "one-time" &&
    amount > 0 &&
    toDisplayFromBdt(amount) < minDisplay;
  const amountError = amountTooHigh
    ? `This student still needs only ${format(remaining)}. Enter that amount or less.`
    : amountTooLow
      ? `The minimum one-time donation is ${format(MIN_ONE_TIME_BDT)}.`
      : null;
  const blockedByAmount = amount <= 0 || amountTooHigh || amountTooLow;
  const canSubmit = !blockedByAmount && !form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    if (!session?.donorId) {
      toast.error("Please sign in as a donor before submitting a donation.");
      return;
    }
    if (amountTooHigh) {
      toast.error(
        `This student still needs only ${format(remaining)}. Enter that amount or less.`,
      );
      return;
    }

    try {
      const donation = await submitDonation({
        donorId: session.donorId,
        studentId: student.id,
        type,
        amount: values.amount,
        method: values.method,
        transactionId: values.transactionId,
        senderReference: values.senderReference,
        paymentDate: values.paymentDate,
        message: values.message,
      });
      setSubmitted(donation);
      toast.success("Donation submitted. Awaiting verification.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not submit your donation. Please try again.",
      );
    }
  });

  if (!hydrated) {
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-white" />
        <div className="h-[300px] animate-pulse rounded-2xl border border-border bg-white" />
      </div>
    );
  }

  if (!session || session.role !== "donor") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-border bg-white p-7 text-center shadow-sm">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-brand-light text-brand-dark">
          <LockKeyhole className="size-5" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-navy">
          Sign in to support {student.fullName.split(" ")[0]}
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-slate-muted">
          Donor accounts keep your donation history and verification status in
          one place. Payments are manual — our finance team verifies every
          transfer.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link href={`/login?next=${encodeURIComponent(`/students/${student.slug}/donate`)}`}>
              Sign in
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/register">Create an account</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div className="bg-gradient-to-br from-brand-deep to-brand-dark p-6 text-center text-white">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-white/15">
              <CheckCircle2 className="size-6" />
            </span>
            <h2 className="mt-3 text-xl font-bold">Thank you for your kindness</h2>
            <p className="mt-1 text-[12.5px] text-white/70">
              Your payment details are in. Our team will verify them by hand.
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-amber-800">
                <Clock3 className="size-4" />
                <span className="text-[12.5px] font-semibold">
                  Awaiting verification
                </span>
              </div>
              <StatusPill tone="warning">Pending</StatusPill>
            </div>

            <dl className="mt-4 space-y-2.5 text-[12.5px]">
              {[
                ["Receipt number", submitted.receiptNumber],
                ["Student", student.fullName],
                ["Support type", donationTypeLabels[submitted.type]],
                ["Amount", format(submitted.amount)],
                ["Payment method", paymentMethodLabels[submitted.method]],
                ["Transaction ID", submitted.transactionId],
                ["Payment date", formatDate(submitted.paymentDate)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-4 border-b border-dashed border-border pb-2.5 last:border-0 last:pb-0"
                >
                  <dt className="text-slate-muted">{label}</dt>
                  <dd className="text-right font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 rounded-xl bg-surface p-3.5">
              <p className="text-[11.5px] font-semibold text-navy">
                What happens next?
              </p>
              <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-muted">
                <li>1. Our finance team matches your transaction within 1–2 business days.</li>
                <li>2. If approved, the donation is added to {student.fullName.split(" ")[0]}&apos;s campaign.</li>
                <li>3. You can follow the status in your donor dashboard.</li>
              </ol>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button asChild className="flex-1">
                <Link href="/dashboard/donations">View my donations</Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link href={`/students/${student.slug}`}>Back to profile</Link>
              </Button>
            </div>
            <p className="mt-3 text-center text-[10.5px] text-slate-muted">
              Pending donations never increase the public campaign total.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="min-w-0 space-y-4">
        {fullyFunded ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-emerald-600 text-white">
              <CheckCircle2 className="size-6" />
            </span>
            <h2 className="mt-3 text-lg font-bold text-emerald-900">
              This student is fully funded
            </h2>
            <p className="mt-1 text-[12.5px] text-emerald-800">
              The funding target is complete, so this campaign no longer accepts
              donations. Thank you for the support.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/students">See other students</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Manual payment highlight */}
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Landmark className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-emerald-900">
                  Manual payment — three small steps
                </p>
                <p className="text-[11.5px] leading-relaxed text-emerald-800/90">
                  Choose the amount, send the money by bKash, Nagad or bank, then
                  paste your transaction ID below. Our finance team verifies it
                  by hand within 1–2 days.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-sky-800">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong className="font-semibold">
                  Automatic online payment is in progress.
                </strong>{" "}
                Until it is ready, all payments are manual and checked by our
                team.
              </span>
            </div>

            {/* 1. Amount */}
            <section className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
              <SectionTitle
                step={1}
                title="Choose your amount"
                hint={`Still needed: ${format(remaining)}`}
              />

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {supportTypes.map((option) => {
                  const selected = type === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setType(option.value)}
                      title={option.label}
                      className={cn(
                        "flex items-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-left text-[12px] font-semibold transition-colors",
                        selected
                          ? "border-brand bg-brand text-white"
                          : "border-border bg-white text-ink hover:border-brand/30 hover:bg-surface",
                      )}
                      aria-pressed={selected}
                    >
                      <option.icon className="size-3.5 shrink-0" />
                      <span className="truncate">{option.short}</span>
                    </button>
                  );
                })}
              </div>

              {type === "one-time" ? (
                <div className="mt-3 max-w-sm">
                  <label
                    htmlFor="custom-amount"
                    className="mb-1 block text-[11px] font-medium text-ink"
                  >
                    Enter your own amount ({currency})
                  </label>
                  <Input
                    id="custom-amount"
                    type="number"
                    min={minDisplay}
                    max={
                      currency === "USD"
                        ? Math.max(0, Math.floor(remaining / rate))
                        : Math.max(0, Math.floor(remaining))
                    }
                    step={1}
                    value={amount > 0 ? toDisplayFromBdt(amount) : ""}
                    onChange={(event) => {
                      const raw = event.target.value;
                      if (!raw) {
                        setAmount(0);
                        return;
                      }
                      const parsed = Number(raw);
                      if (Number.isFinite(parsed)) {
                        setAmount(toBdtFromDisplay(parsed));
                      }
                    }}
                    placeholder={currency === "USD" ? "e.g. 20" : "e.g. 2500"}
                  />
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-muted">
                    One-time donations are always a custom amount. Minimum{" "}
                    {format(MIN_ONE_TIME_BDT)}. You cannot give more than the
                    remaining need ({format(remaining)}).
                  </p>
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-brand/20 bg-brand-soft p-4">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-brand-dark uppercase">
                        {donationTypeLabels[type]}
                      </p>
                      <p className="mt-0.5 text-2xl font-extrabold text-brand-dark">
                        {format(amount)}
                      </p>
                    </div>
                    {type === "monthly" && (
                      <p className="text-[11px] text-slate-muted">
                        Cancel any time by stopping the payment.
                      </p>
                    )}
                  </div>
                  {type === "monthly" && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {monthlyOptions.map(
                        (tier, index) => {
                          const disabled = tier > remaining;
                          return (
                            <button
                              key={tier}
                              type="button"
                              disabled={disabled}
                              onClick={() => setAmount(tier)}
                              className={cn(
                                "rounded-xl border px-3 py-2 text-left transition-colors",
                                disabled
                                  ? "cursor-not-allowed border-border bg-white/50 opacity-50"
                                  : amount === tier
                                    ? "border-brand bg-white shadow-sm"
                                    : "border-border bg-white/60 hover:border-brand/30",
                              )}
                            >
                              <span className="block text-[12.5px] font-extrabold text-brand-dark">
                                {format(tier)}
                              </span>
                              <span className="block text-[10px] text-slate-muted">
                                {index === 0 ? "Full support" : "Partial support"}
                              </span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  )}
                  {type === "semester" && (
                    <>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {semesterOptions.map((tier, index) => {
                          const disabled = tier > remaining;
                          return (
                            <button
                              key={tier}
                              type="button"
                              disabled={disabled}
                              onClick={() => setAmount(tier)}
                              className={cn(
                                "rounded-xl border px-3 py-2 text-left transition-colors",
                                disabled
                                  ? "cursor-not-allowed border-border bg-white/50 opacity-50"
                                  : amount === tier
                                    ? "border-brand bg-white shadow-sm"
                                    : "border-border bg-white/60 hover:border-brand/30",
                              )}
                            >
                              <span className="block text-[12.5px] font-extrabold text-brand-dark">
                                {format(tier)}
                              </span>
                              <span className="block text-[10px] text-slate-muted">
                                {index === 0
                                  ? "1 semester"
                                  : "2 semesters (1 year)"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-slate-muted">
                        Pay once per semester. Two semesters count as one
                        academic year.
                      </p>
                    </>
                  )}
                  {type === "full-scholarship" && (
                    <p className="mt-1.5 text-[11.5px] text-slate-muted">
                      Covers the remaining verified need of this campaign.
                    </p>
                  )}
                </div>
              )}

              {amountError && (
                <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] font-medium text-red-600">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  {amountError}
                </p>
              )}
            </section>

            {/* 2. Pay */}
            <section className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
              <SectionTitle
                step={2}
                title="Send the money"
                hint={`Amount: ${format(amount)}`}
              />

              <Tabs defaultValue="bkash" className="mt-3">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="bkash">bKash</TabsTrigger>
                  <TabsTrigger value="nagad">Nagad</TabsTrigger>
                  <TabsTrigger value="bank-transfer">Bank</TabsTrigger>
                  <TabsTrigger value="international">Abroad</TabsTrigger>
                </TabsList>

                <TabsContent value="bkash" className="mt-3 space-y-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <CopyValue label="bKash number" value={paymentSettings.bkash.number} />
                    <CopyValue
                      label="Account type"
                      value={paymentSettings.bkash.accountType}
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-muted">
                    Use &quot;Send Money&quot; and keep the transaction ID from
                    your confirmation SMS.
                  </p>
                </TabsContent>

                <TabsContent value="nagad" className="mt-3 space-y-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <CopyValue label="Nagad number" value={paymentSettings.nagad.number} />
                    <CopyValue
                      label="Account type"
                      value={paymentSettings.nagad.accountType}
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-muted">
                    Use &quot;Send Money&quot; and keep the transaction ID from
                    your confirmation SMS.
                  </p>
                </TabsContent>

                <TabsContent value="bank-transfer" className="mt-3 space-y-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <CopyValue label="Bank" value={paymentSettings.bank.bankName} />
                    <CopyValue
                      label="Account name"
                      value={paymentSettings.bank.accountName}
                    />
                    <CopyValue
                      label="Account number"
                      value={paymentSettings.bank.accountNumber}
                    />
                    <CopyValue label="Branch" value={paymentSettings.bank.branch} />
                    <CopyValue
                      label="Routing number"
                      value={paymentSettings.bank.routingNumber}
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-muted">
                    Use your name and the student&apos;s name as the reference,
                    then keep the bank slip.
                  </p>
                </TabsContent>

                <TabsContent value="international" className="mt-3 space-y-2">
                  <ol className="space-y-1.5 text-[11px] leading-relaxed text-slate-muted">
                    {internationalSteps.map((item, index) => (
                      <li key={item} className="flex gap-1.5">
                        <span className="font-bold text-brand">{index + 1}.</span>
                        {item}
                      </li>
                    ))}
                  </ol>
                  <p className="text-[11px] leading-relaxed text-slate-muted">
                    Below, choose <strong className="text-ink">Bank transfer</strong>{" "}
                    as the payment method.
                  </p>
                </TabsContent>
              </Tabs>

              {paymentInstructions.length > 0 && (
                <div className="mt-3 rounded-xl border border-border bg-surface px-3 py-2.5">
                  <p className="text-[11px] font-semibold text-navy">
                    Payment notes
                  </p>
                  <ol className="mt-1 space-y-1 text-[11px] leading-relaxed text-slate-muted">
                    {paymentInstructions.map((instruction, index) => (
                      <li key={instruction} className="flex gap-1.5">
                        <span className="font-bold text-brand">{index + 1}.</span>
                        {instruction}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>

            {/* 3. Submit details */}
            <section className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
              <SectionTitle
                step={3}
                title="Submit your payment details"
                hint="Takes about 30 seconds"
              />

              <form onSubmit={onSubmit} className="mt-3 space-y-3" noValidate>
                <div>
                  <p className="mb-1.5 text-[11.5px] font-semibold text-ink">
                    Payment method
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {methods.map((method) => (
                      <button
                        key={method.value}
                        type="button"
                        onClick={() =>
                          form.setValue("method", method.value, {
                            shouldValidate: true,
                          })
                        }
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[12px] font-semibold transition-colors",
                          selectedMethod === method.value
                            ? "border-brand bg-brand-soft text-brand-dark"
                            : "border-border bg-white text-ink hover:border-brand/30",
                        )}
                        aria-pressed={selectedMethod === method.value}
                      >
                        <method.icon className="size-3.5" />
                        {method.label}
                      </button>
                    ))}
                  </div>
                  {form.formState.errors.method && (
                    <p className="mt-1 text-[11px] text-red-600">
                      {form.formState.errors.method.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="transactionId"
                      className="mb-1 block text-[11.5px] font-semibold text-ink"
                    >
                      Transaction ID <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="transactionId"
                      placeholder="e.g. TRX-9F2K71"
                      aria-invalid={Boolean(form.formState.errors.transactionId)}
                      {...form.register("transactionId")}
                    />
                    {form.formState.errors.transactionId && (
                      <p className="mt-1 text-[11px] text-red-600">
                        {form.formState.errors.transactionId.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="senderReference"
                      className="mb-1 block text-[11.5px] font-semibold text-ink"
                    >
                      Sender number / reference{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="senderReference"
                      placeholder="e.g. 01700-000201"
                      aria-invalid={Boolean(form.formState.errors.senderReference)}
                      {...form.register("senderReference")}
                    />
                    {form.formState.errors.senderReference && (
                      <p className="mt-1 text-[11px] text-red-600">
                        {form.formState.errors.senderReference.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="paymentDate"
                      className="mb-1 block text-[11.5px] font-semibold text-ink"
                    >
                      Payment date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="paymentDate"
                      type="date"
                      max={today}
                      aria-invalid={Boolean(form.formState.errors.paymentDate)}
                      {...form.register("paymentDate")}
                    />
                    {form.formState.errors.paymentDate && (
                      <p className="mt-1 text-[11px] text-red-600">
                        {form.formState.errors.paymentDate.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="amount"
                      className="mb-1 block text-[11.5px] font-semibold text-ink"
                    >
                      Amount (BDT)
                    </label>
                    <Input
                      id="amount"
                      type="number"
                      readOnly
                      tabIndex={-1}
                      className="bg-muted/60 font-semibold"
                      aria-invalid={Boolean(form.formState.errors.amount)}
                      {...form.register("amount", { valueAsNumber: true })}
                    />
                    {form.formState.errors.amount && (
                      <p className="mt-1 text-[11px] text-red-600">
                        {form.formState.errors.amount.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="mb-1 block text-[11.5px] font-semibold text-ink"
                  >
                    Message (optional)
                  </label>
                  <Textarea
                    id="message"
                    rows={2}
                    maxLength={500}
                    placeholder="Anything our team should know about this payment…"
                    {...form.register("message")}
                  />
                  {form.formState.errors.message && (
                    <p className="mt-1 text-[11px] text-red-600">
                      {form.formState.errors.message.message}
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  Submit each transaction ID once. Duplicate IDs are rejected
                  during verification.
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={!canSubmit}
                >
                  {form.formState.isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <BadgeCheck className="size-4" />
                  )}
                  {form.formState.isSubmitting
                    ? "Submitting…"
                    : `Submit ${format(amount)} for verification`}
                </Button>
              </form>
            </section>
          </>
        )}
      </div>

      <aside className="space-y-3 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold tracking-[0.18em] text-slate-muted uppercase">
            Supporting
          </p>
          <div className="mt-2.5 flex items-center gap-3">
            <StudentAvatar name={student.fullName} size="md" />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-bold text-navy">
                {student.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-muted">
                {student.institution}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-slate-muted">
              <span>{format(funding.raised)} raised</span>
              <span>{funding.percent}%</span>
            </div>
            <FundingProgress percent={funding.percent} className="mt-1.5" />
            <p className="mt-1.5 text-[10.5px] text-slate-muted">
              {format(remaining)} still needed
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold tracking-[0.18em] text-slate-muted uppercase">
            Your support
          </p>
          <dl className="mt-2.5 space-y-2 text-[12px]">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-muted">Type</dt>
              <dd className="font-semibold text-ink">
                {donationTypeLabels[type]}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-muted">Amount</dt>
              <dd className="font-bold text-brand-dark">{format(amount)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-muted">Status</dt>
              <dd>
                <StatusPill tone="warning">Pending verification</StatusPill>
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <h3 className="flex items-center gap-2 text-[12px] font-bold text-navy">
            <ShieldCheck className="size-4 text-brand" />
            Verified process
          </h3>
          <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-slate-muted">
            <li>• Manual payments only — no card details are collected.</li>
            <li>• Our finance team verifies every transaction by hand.</li>
            <li>• You cannot donate more than the remaining need.</li>
          </ul>
        </div>

        {whatsappContact.number && (
          <a
            href={`https://wa.me/${whatsappContact.number.replace(/[^0-9]/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 transition-colors hover:bg-emerald-100/70"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Phone className="size-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11.5px] font-bold text-emerald-900">
                Need help? WhatsApp us
              </p>
              <p className="truncate text-[10.5px] text-emerald-800/80">
                {whatsappContact.name} · {whatsappContact.number}
              </p>
            </div>
            <ArrowRight className="ml-auto size-3.5 shrink-0 text-emerald-700" />
          </a>
        )}
      </aside>
    </div>
  );
}
