"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { 
  RocketIcon, 
  FileTextIcon, 
  Code2Icon, 
  VideoIcon, 
  ChevronRightIcon, 
  SparklesIcon,
  ShieldCheckIcon,
  ZapIcon,
  CheckCircle2Icon,
  GithubIcon,
  TwitterIcon,
  LinkedinIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRef } from "react";
import { authClient } from "@/lib/auth-client";


const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
};

const stagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

import dynamic from "next/dynamic";

const Editor = dynamic(() => import("@monaco-editor/react"), { 
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#1e1e1e] animate-pulse" />
});

export const HomeView = () => {
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string } | undefined;
  const role = user?.role;
  const targetRef = useRef<HTMLDivElement>(null);


  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.8]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-white overflow-x-hidden selection:bg-primary/30 selection:text-white" ref={targetRef}>
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[150px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[150px] animate-pulse delay-700" />
        <div className="absolute top-[40%] left-[60%] w-[30%] h-[30%] rounded-full bg-purple-500/10 blur-[120px] animate-pulse delay-1000" />
      </div>

      {/* Navigation */}
      <motion.nav 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-7xl z-50 flex items-center justify-between px-6 py-4 backdrop-blur-md bg-[#0A0C10]/60 border border-white/10 rounded-full shadow-[0_4px_30px_rgba(0,0,0,0.1)]"
      >
        <div className="flex items-center gap-3">
          <div className="size-10 bg-gradient-to-br from-primary to-blue-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.5)]">
            <RocketIcon className="size-5 text-white" />
          </div>
          <span className="text-2xl font-black tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">IntelliHire</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/70">
          <a href="#features" className="hover:text-white transition-colors relative group">
            Features
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
          </a>
          <a href="#how-it-works" className="hover:text-white transition-colors relative group">
            How it Works
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
          </a>
          <a href="#testimonials" className="hover:text-white transition-colors relative group">
            Testimonials
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
          </a>
        </div>
        <div className="flex items-center gap-3">
          {session ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild className="hidden md:inline-flex hover:bg-white/5 rounded-full px-6">
                <Link href={role === "recruiter" ? "/interviews" : "/meetings"}>Dashboard</Link>
              </Button>
              <Button 
                variant="outline" 
                onClick={() => authClient.signOut()} 
                className="rounded-full px-6 border-white/10 bg-white/5 hover:bg-white/10 text-white"
              >
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden md:inline-flex hover:bg-white/5 rounded-full px-6">
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button asChild className="rounded-full px-6 shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:shadow-[0_0_30px_rgba(59,130,246,0.6)] transition-all hover:-translate-y-0.5">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </motion.nav>

      {/* Hero Section */}
      <motion.section 
        style={{ opacity, scale }}
        className="relative z-10 pt-40 pb-20 px-6 text-center max-w-6xl mx-auto min-h-screen flex flex-col justify-center items-center"
      >
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8"
        >
          <SparklesIcon className="size-4 text-primary animate-pulse" />
          <span className="text-xs font-bold text-primary uppercase tracking-widest">Next Generation Career Platform</span>
        </motion.div>
        
        <motion.h1 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter mb-8 leading-[0.95]"
        >
          Elevate Your <br className="hidden md:block"/>
          <span className="relative">
            <span className="relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-primary to-purple-500">Career</span>
            <motion.span 
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1, delay: 1 }}
              className="absolute bottom-2 left-0 h-4 md:h-8 bg-primary/20 -z-10 rounded-lg"
            />
          </span> 
          <br /> 
          with AI Precision.
        </motion.h1>
        
        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-lg md:text-2xl text-white/60 max-w-3xl mx-auto mb-12 leading-relaxed font-light"
        >
          The all-in-one platform for modern job seekers. Analyze resumes, master technical challenges, 
          and excel in AI-led interviews with IntelliHire.
        </motion.p>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="flex flex-col md:flex-row items-center justify-center gap-6 w-full md:w-auto"
        >
          <Button size="lg" asChild className="w-full md:w-auto h-16 px-10 text-lg font-bold rounded-full group transition-all hover:scale-105 bg-white text-black hover:bg-white/90">
            <Link href={role === "recruiter" ? "/interviews" : "/meetings"}>
              {session ? "Enter Dashboard" : "Get Started"}

              <ChevronRightIcon className="ml-2 size-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" className="w-full md:w-auto h-16 px-10 text-lg font-bold rounded-full border-white/10 bg-white/10 text-white backdrop-blur-sm">
            <VideoIcon className="mr-2 size-5" />
            Watch Demo
          </Button>
        </motion.div>

        {/* Dashboard Preview Image/Mockup */}
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.8, type: "spring" }}
          className="mt-24 relative w-full max-w-5xl mx-auto rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_100px_rgba(59,130,246,0.15)] bg-[#1e1e1e]"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-[#0A0C10]/50">
            <div className="flex gap-1.5">
              <div className="size-3 rounded-full bg-red-500/80" />
              <div className="size-3 rounded-full bg-yellow-500/80" />
              <div className="size-3 rounded-full bg-green-500/80" />
            </div>
            <div className="text-xs text-white/40 ml-4 font-mono font-bold tracking-wider">solution.ts</div>
          </div>
          <div className="bg-[#1e1e1e] aspect-[16/9] w-full text-left p-2">
            <Editor
              height="100%"
              defaultLanguage="typescript"
              theme="vs-dark"
              options={{
                minimap: { enabled: false },
                fontSize: 16,
                padding: { top: 20 },
                readOnly: false,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                fontFamily: "var(--font-mono)",
                cursorBlinking: "smooth"
              }}
              defaultValue={`// Welcome to IntelliHire Code Editor
// Try editing this code!

function twoSum(nums: number[], target: number): number[] {
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        if (map.has(complement)) {
            return [map.get(complement), i];
        }
        map.set(nums[i], i);
    }
    return [];
}

console.log(twoSum([2, 7, 11, 15], 9));`}
            />
          </div>
        </motion.div>
      </motion.section>

      {/* Stats Section */}
      <section className="relative z-10 py-12 border-y border-white/5 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-white/5">
          {[
            { label: "Active Users", value: "10K+" },
            { label: "Resumes Analyzed", value: "50K+" },
            { label: "Interviews Mocked", value: "100K+" },
            { label: "Success Rate", value: "94%" },
          ].map((stat, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, scale: 0.5 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="text-center px-4"
            >
              <div className="text-4xl md:text-5xl font-black text-white mb-2">{stat.value}</div>
              <div className="text-sm text-white/50 font-medium uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="relative z-10 py-32 px-6 max-w-7xl mx-auto">
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeIn}
          className="text-center mb-20"
        >
          <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">Master Every Step</h2>
          <p className="text-xl text-white/50 max-w-2xl mx-auto">Everything you need to land your dream role, powered by advanced artificial intelligence.</p>
        </motion.div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {/* Feature 1 */}
          <motion.div variants={fadeIn}>
            <Card className="h-full bg-white/[0.02] border-white/5 hover:border-primary/30 transition-all duration-500 hover:-translate-y-2 group overflow-hidden relative backdrop-blur-sm rounded-3xl">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardContent className="p-10 relative z-10">
                <div className="size-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-500">
                  <FileTextIcon className="size-8 text-primary" />
                </div>
                <h3 className="text-3xl font-bold mb-4 tracking-tight text-white/80">Resume Analyzer</h3>
                <p className="text-white/60 leading-relaxed mb-8 text-lg">
                  Get instant ATS-based feedback on your resume. Optimize your content for specific job descriptions 
                  and increase your callback rate dramatically.
                </p>
                <Link href="/resume-analyzer" className="inline-flex items-center text-primary font-bold hover:gap-3 transition-all text-lg group/link">
                  Try Analyzer <ChevronRightIcon className="size-5 ml-1 group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          {/* Feature 2 */}
          <motion.div variants={fadeIn}>
            <Card className="h-full bg-white/[0.02] border-white/5 hover:border-blue-500/30 transition-all duration-500 hover:-translate-y-2 group overflow-hidden relative backdrop-blur-sm rounded-3xl">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardContent className="p-10 relative z-10">
                <div className="size-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-blue-500/20 transition-all duration-500">
                  <Code2Icon className="size-8 text-blue-400" />
                </div>
                <h3 className="text-3xl font-bold mb-4 tracking-tight text-white/80">Code Editor</h3>
                <p className="text-white/60 leading-relaxed mb-8 text-lg">
                  Practice complex coding challenges in an integrated, high-performance environment. 
                  Execute code in real-time and master technical rounds.
                </p>
                <Link href="/code-editor" className="inline-flex items-center text-blue-400 font-bold hover:gap-3 transition-all text-lg group/link">
                  Start Coding <ChevronRightIcon className="size-5 ml-1 group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          {/* Feature 3 */}
          <motion.div variants={fadeIn}>
            <Card className="h-full bg-white/[0.02] border-white/5 hover:border-purple-500/30 transition-all duration-500 hover:-translate-y-2 group overflow-hidden relative backdrop-blur-sm rounded-3xl">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardContent className="p-10 relative z-10">
                <div className="size-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-purple-500/20 transition-all duration-500">
                  <VideoIcon className="size-8 text-purple-400" />
                </div>
                <h3 className="text-3xl font-bold mb-4 tracking-tight text-white/80">AI Interviews</h3>
                <p className="text-white/60 leading-relaxed mb-8 text-lg">
                  Conduct simulated interviews with our intelligent agents. Get actionable feedback on your 
                  performance, tone, and technical accuracy.
                </p>
                <Link href="/meetings" className="inline-flex items-center text-purple-400 font-bold hover:gap-3 transition-all text-lg group/link">
                  Mock Interview <ChevronRightIcon className="size-5 ml-1 group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="relative z-10 py-32 px-6 bg-black/40">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeIn}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">Your Path to Success</h2>
            <p className="text-xl text-white/50 max-w-2xl mx-auto">A simple, effective process designed to land you offers.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { title: "Upload Resume", desc: "Get instant ATS scoring and optimization tips.", icon: <FileTextIcon className="size-6" /> },
              { title: "Skill Up", desc: "Practice coding questions tailored to your target role.", icon: <Code2Icon className="size-6" /> },
              { title: "Mock Interviews", desc: "Face realistic AI interviewers in any domain.", icon: <VideoIcon className="size-6" /> },
              { title: "Get Hired", desc: "Walk into real interviews with supreme confidence.", icon: <CheckCircle2Icon className="size-6" /> }
            ].map((step, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.2 }}
                className="relative text-center group"
              >
                {i !== 3 && <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-[2px] bg-white/10 group-hover:bg-primary/50 transition-colors" />}
                <div className="size-20 mx-auto bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10 group-hover:border-primary/50 group-hover:bg-primary/10 transition-all duration-300 relative z-10">
                  <div className="text-white/80 group-hover:text-primary transition-colors">
                    {step.icon}
                  </div>
                </div>
                <h4 className="text-xl font-bold mb-3">{step.title}</h4>
                <p className="text-white/50">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust/Values Section */}
      <section className="relative z-10 py-32 bg-primary/[0.02] border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-16 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div className="size-20 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
              <ShieldCheckIcon className="size-10 text-primary" />
            </div>
            <h4 className="text-2xl font-bold">Privacy First</h4>
            <p className="text-lg text-white/50">Your data is encrypted and never shared with third parties. Your resume stays yours.</p>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <div className="size-20 mx-auto bg-blue-500/10 rounded-full flex items-center justify-center">
              <ZapIcon className="size-10 text-blue-500" />
            </div>
            <h4 className="text-2xl font-bold">Real-time Insights</h4>
            <p className="text-lg text-white/50">Get instant, actionable feedback powered by the most advanced LLM models available.</p>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="space-y-6"
          >
            <div className="size-20 mx-auto bg-purple-500/10 rounded-full flex items-center justify-center">
              <SparklesIcon className="size-10 text-purple-500" />
            </div>
            <h4 className="text-2xl font-bold">Industry Standard</h4>
            <p className="text-lg text-white/50">Our evaluations are strictly aligned with the latest trends and rubrics in global tech hiring.</p>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-32 px-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto bg-gradient-to-br from-primary/20 via-[#0A0C10] to-blue-600/20 rounded-[3rem] p-12 md:p-20 text-center border border-white/10 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay" />
          <div className="relative z-10">
            <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">Ready to ace your next interview?</h2>
            <p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto">
              Join thousands of professionals who have transformed their careers with IntelliHire.
            </p>
            <Button size="lg" asChild className="h-16 px-12 text-lg font-bold rounded-full bg-white text-black hover:bg-white/90 shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all hover:scale-105">
              <Link href="/sign-up">Start for Free Today</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 pt-20 pb-10 px-6 bg-[#050608] border-t border-white/5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="md:col-span-1 space-y-6">
            <div className="flex items-center gap-3">
              <div className="size-8 bg-primary rounded-lg flex items-center justify-center">
                <RocketIcon className="size-4 text-white" />
              </div>
              <span className="text-xl font-black tracking-tighter italic">IntelliHire</span>
            </div>
            <p className="text-sm text-white/50 leading-relaxed">
              Empowering the next generation of tech talent with AI-driven career tools.
            </p>
            <div className="flex gap-4 text-white/40">
              <a href="#" className="hover:text-white transition-colors"><TwitterIcon className="size-5" /></a>
              <a href="#" className="hover:text-white transition-colors"><GithubIcon className="size-5" /></a>
              <a href="#" className="hover:text-white transition-colors"><LinkedinIcon className="size-5" /></a>
            </div>
          </div>
          
          <div>
            <h4 className="font-bold mb-6 text-white/90">Platform</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><Link href="/resume-analyzer" className="hover:text-white transition-colors">Resume Analyzer</Link></li>
              <li><Link href="/code-editor" className="hover:text-white transition-colors">Code Editor</Link></li>
              <li><Link href="/meetings" className="hover:text-white transition-colors">AI Interviews</Link></li>
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white/90">Resources</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Interview Prep Guide</a></li>
              <li><a href="#" className="hover:text-white transition-colors">System Design</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white/90">Legal</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/30">© {new Date().getFullYear()} IntelliHire Inc. All rights reserved.</p>
          <div className="flex items-center gap-2 text-xs text-white/30">
            <span>Designed with</span>
            <span className="text-red-500 animate-pulse">❤️</span>
            <span>for elite professionals.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
