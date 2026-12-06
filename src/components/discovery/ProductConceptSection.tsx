"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Home, CalendarClock, Sparkles } from "lucide-react";

export function ProductConceptSection() {
  const pillars = [
    {
      icon: Home,
      title: "My Home & Asset Memory",
      problem: "Customers lose technician notes, parts replaced, and service dates in scattered chats.",
      solution: "Structured household asset & service memory tagged CUSTOMER_ENTERED with warranty notes and receipts.",
    },
    {
      icon: ShieldCheck,
      title: "Grounded Care & Recovery",
      problem: "Post-service uncertainty leads to avoidable callbacks, surface damage, or premature churn.",
      solution: "Category-specific recovery checklists with citations, explicit provider-terms disclaimers, and safety-critical escalation.",
    },
    {
      icon: CalendarClock,
      title: "Customer-Controlled Planner",
      problem: "Unsolicited booking spam and guessed reminders erode customer trust.",
      solution: "User-chosen target dates, recurring maintenance notes, and transparent recommendations with dismiss/edit controls.",
    },
    {
      icon: Sparkles,
      title: "Grounded AI Companion",
      problem: "Generic chatbots hallucinate warranty coverage or offer unsafe DIY repair advice.",
      solution: "Retrieves saved household facts first, separates facts from suggestions, and refuses electrical/gas fault diagnosis.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Product Concept &amp; Features — Home Care Companion
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            How research synthesis translates into the Urban Company Home Care &amp; Recovery Companion: Research finding → Customer problem → Product opportunity → Companion feature.
          </p>
        </div>
        <Link
          href="/companion"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 self-start"
        >
          Open Home Care Companion <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.title}
              className="bg-white p-5 rounded-xl border border-slate-200 space-y-2"
            >
              <div className="flex items-center gap-2 text-indigo-600">
                <Icon className="w-4 h-4" />
                <h2 className="text-sm font-bold text-slate-900">{p.title}</h2>
              </div>
              <p className="text-xs text-slate-600">
                <strong>Customer Friction:</strong> {p.problem}
              </p>
              <p className="text-xs text-slate-700">
                <strong>Product Solution:</strong> {p.solution}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
