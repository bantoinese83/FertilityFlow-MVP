import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Calendar, MessageCircle, ClipboardList, Check } from "lucide-react";

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-foreground/80">
      {children}
    </span>
  );
}

function CalendarPreview() {
  const days = [
    { name: 'Sun', date: '12', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      { type: 'appointment', time: '2:30 PM', title: 'Ultrasound', color: 'bg-purple-100 text-purple-700 border-purple-200' }
    ]},
    { name: 'Mon', date: '13', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' }
    ]},
    { name: 'Tue', date: '14', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' }
    ]},
    { name: 'Wed', date: '15', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      { type: 'appointment', time: '2:30 PM', title: 'Blood Work', color: 'bg-purple-100 text-purple-700 border-purple-200' }
    ]},
    { name: 'Thu', date: '16', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' }
    ]},
    { name: 'Fri', date: '17', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      { type: 'appointment', time: '2:30 PM', title: 'Consultation', color: 'bg-purple-100 text-purple-700 border-purple-200' }
    ]},
    { name: 'Sat', date: '18', events: [
      { type: 'medication', time: '7:00 AM', title: 'Medication', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      { type: 'appointment', time: '2:30 PM', title: 'Ultrasound', color: 'bg-purple-100 text-purple-700 border-purple-200' }
    ]}
  ];

  return (
    <div className="rounded-xl border bg-gradient-to-br from-white to-gray-50/50 p-6 shadow-lg">
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
            <Calendar className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">This Week</h3>
            <p className="text-xs text-gray-500">March 12-18, 2024</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div>
          <span className="font-medium">Timezone aware</span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 mt-4 text-xs">
        {days.map((day, i) => (
          <div key={i} className="text-center">
            <div className="mb-2">
              <div className="font-medium text-gray-900 mb-1">{day.name}</div>
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mx-auto">
                <span className="text-xs font-medium text-gray-700">{day.date}</span>
              </div>
            </div>
            <div className="space-y-1.5 min-h-[60px]">
              {day.events.map((event, j) => (
                <div key={j} className={`rounded-md border px-1.5 py-1 text-[10px] font-medium ${event.color} shadow-sm`}>
                  <div className="font-semibold">{event.time}</div>
                  <div className="truncate">{event.title}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-blue-500"></div>
              <span className="text-gray-600">Medications</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-purple-500"></div>
              <span className="text-gray-600">Appointments</span>
            </div>
          </div>
          <div className="text-gray-500">6 events this week</div>
        </div>
      </div>
    </div>
  );
}

function MessagePreview() {
  const messages = [
    {
      id: 1,
      sender: 'Dr. Carter',
      initials: 'DC',
      avatar: 'bg-gradient-to-br from-blue-500 to-indigo-600',
      message: 'Please confirm your medication dose for tonight. The protocol specifies 150mg of the stimulation medication.',
      timestamp: '2:30 PM',
      status: 'read',
      isDoctor: true
    },
    {
      id: 2,
      sender: 'Sarah Chen',
      initials: 'SC',
      avatar: 'bg-gradient-to-br from-pink-400 to-rose-500',
      message: 'Thanks! I received the reminder. Calendar looks good for tomorrow. Should I take the medication with food?',
      timestamp: '2:35 PM',
      status: 'read',
      isDoctor: false
    },
    {
      id: 3,
      sender: 'Dr. Carter',
      initials: 'DC',
      avatar: 'bg-gradient-to-br from-blue-500 to-indigo-600',
      message: 'Yes, please take it with a light meal to avoid any stomach discomfort. Let me know if you experience any side effects.',
      timestamp: '2:37 PM',
      status: 'delivered',
      isDoctor: true
    }
  ];

  return (
    <div className="rounded-xl border bg-gradient-to-br from-white to-gray-50/50 p-6 shadow-lg">
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <MessageCircle className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Secure Messages</h3>
            <p className="text-xs text-gray-500">End-to-end encrypted</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
          <span className="text-xs text-emerald-600 font-medium">Online</span>
        </div>
      </div>

      <div className="space-y-4 mt-4 max-h-64 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={msg.id} className={`flex gap-3 ${msg.isDoctor ? 'justify-start' : 'justify-end'}`}>
            {msg.isDoctor && (
              <div className={`h-8 w-8 shrink-0 rounded-full ${msg.avatar} flex items-center justify-center text-xs font-semibold text-white shadow-sm`}>
                {msg.initials}
              </div>
            )}
            <div className={`flex flex-col max-w-[75%] ${msg.isDoctor ? 'items-start' : 'items-end'}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-gray-900">{msg.sender}</span>
                <span className="text-xs text-gray-500">{msg.timestamp}</span>
                {!msg.isDoctor && (
                  <div className="flex items-center gap-1">
                    {msg.status === 'read' && <div className="h-1 w-1 rounded-full bg-blue-500"></div>}
                    {msg.status === 'delivered' && <div className="h-1 w-1 rounded-full bg-gray-400"></div>}
                  </div>
                )}
              </div>
              <div className={`rounded-2xl px-4 py-2 shadow-sm ${
                msg.isDoctor
                  ? 'bg-white border border-gray-200 text-gray-800'
                  : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
              }`}>
                <p className={`text-sm leading-relaxed ${msg.isDoctor ? 'text-gray-800' : 'text-white'}`}>
                  {msg.message}
                </p>
              </div>
              {index === messages.length - 1 && msg.isDoctor && (
                <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                  <span>Typing...</span>
                  <div className="flex gap-1">
                    <div className="h-1 w-1 rounded-full bg-gray-400 animate-bounce"></div>
                    <div className="h-1 w-1 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="h-1 w-1 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              )}
            </div>
            {!msg.isDoctor && (
              <div className={`h-8 w-8 shrink-0 rounded-full ${msg.avatar} flex items-center justify-center text-xs font-semibold text-white shadow-sm`}>
                {msg.initials}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-blue-500"></div>
              <span className="text-gray-600">Patient messages</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
              <span className="text-gray-600">Provider responses</span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-gray-500">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>Real-time sync</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Index() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.18),transparent_60%)]" aria-hidden />
        <div className="container flex flex-col items-center gap-6 py-20 text-center md:py-28">
          <h1 className="max-w-4xl text-balance text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            Your IVF Journey, Simplified
          </h1>
          <p className="max-w-2xl text-muted-foreground text-lg">
            The complete platform that keeps you organized and connected throughout your fertility treatment. Never miss an appointment or medication again.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/auth">Get Started</Link>
            </Button>
          </div>
          <div className="mt-10 grid w-full gap-6 md:grid-cols-2">
            <CalendarPreview />
            <MessagePreview />
          </div>
        </div>
      </section>

      {/* How it helps */}
      <section className="container py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-4">Everything you need for IVF success</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            From your first consultation to treatment completion, FertilityFlow keeps you organized, informed, and supported every step of the way.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-3 h-9 w-9 rounded-md bg-primary/15 text-primary grid place-items-center">
              <Calendar className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">Never miss an appointment</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Smart calendar with medication reminders, appointment notifications, and timezone-aware scheduling.
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-3 h-9 w-9 rounded-md bg-primary/15 text-primary grid place-items-center">
              <MessageCircle className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">Stay connected</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Secure messaging with your care team. Get questions answered quickly and stay informed about your progress.
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6">
            <div className="mb-3 h-9 w-9 rounded-md bg-primary/15 text-primary grid place-items-center">
              <ClipboardList className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">Follow your protocol</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Guided treatment plans with automatic milestone tracking and personalized care instructions.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="container py-16">
        <div className="grid gap-8 md:grid-cols-2 items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-4">For Patients</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Reduce stress and anxiety</h4>
                  <p className="text-sm text-muted-foreground">Know exactly what to expect each day of your treatment cycle.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Stay organized</h4>
                  <p className="text-sm text-muted-foreground">All your appointments, medications, and notes in one secure place.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Get support when you need it</h4>
                  <p className="text-sm text-muted-foreground">Direct access to your care team through secure messaging.</p>
                </div>
              </div>
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-4">For Providers</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Streamline your workflow</h4>
                  <p className="text-sm text-muted-foreground">Manage all patients from a single, intuitive dashboard.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Improve patient compliance</h4>
                  <p className="text-sm text-muted-foreground">Automated reminders help patients stay on track with their treatment.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 rounded-full bg-primary/15 text-primary grid place-items-center mt-0.5">
                  <Check className="h-3 w-3" />
                </div>
                <div>
                  <h4 className="font-semibold">Better outcomes</h4>
                  <p className="text-sm text-muted-foreground">Organized patients have better treatment adherence and results.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-20">
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-background p-8 md:p-12">
          <div className="max-w-2xl space-y-2 text-center mx-auto">
            <h2 className="text-2xl font-bold tracking-tight">Ready to simplify your IVF journey?</h2>
            <p className="text-muted-foreground">
              Join thousands of patients and providers who trust FertilityFlow to manage their fertility treatment.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/auth">Get Started Today</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
