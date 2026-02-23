'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn, generateUUID } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'
import { FiSearch, FiUser, FiMapPin, FiMail, FiGlobe, FiPlus, FiTrash2, FiArrowLeft, FiClock, FiExternalLink, FiLinkedin, FiTwitter, FiGithub, FiHome, FiMenu, FiX, FiShield, FiAlertCircle, FiCheckCircle, FiLink, FiPhone, FiChevronRight, FiLoader, FiDatabase, FiActivity } from 'react-icons/fi'
import { formatDistanceToNow } from 'date-fns'

// ===== CONSTANTS =====
const MANAGER_AGENT_ID = '699c69ee8efad8fd31d1f70b'
const STORAGE_KEY = 'intellisearch_sessions'

// ===== TYPES =====
interface ContactInfo {
  email: string
  phone: string
  website: string
}

interface PublicProfile {
  platform: string
  url: string
  confidence: string
}

interface SocialLink {
  platform: string
  url: string
}

interface MentionArticle {
  title: string
  url: string
  source: string
  date: string
  snippet: string
}

interface ConfidenceBreakdown {
  identity: string
  professional: string
  social_presence: string
  contact: string
}

interface SourceItem {
  url: string
  type: string
  reliability: string
}

interface IntelligenceResult {
  full_name: string
  aliases: string[]
  company: string
  role_title: string
  bio_summary: string
  public_profiles: PublicProfile[]
  social_links: SocialLink[]
  mentions_and_articles: MentionArticle[]
  contact_info: ContactInfo
  location: string
  overall_confidence: string
  confidence_breakdown: ConfidenceBreakdown
  conflicting_info: string[]
  sources: SourceItem[]
}

interface SearchInputs {
  name: string
  email: string
  company: string
  location: string
  designation: string
  additional_criteria: string
}

interface SearchSession {
  id: string
  timestamp: string
  inputs: SearchInputs
  results: IntelligenceResult
  resultCount: number
  overallConfidence: string
}

type AppView = 'dashboard' | 'search' | 'results' | 'session-detail'

// ===== SAMPLE DATA =====
const SAMPLE_RESULTS: IntelligenceResult = {
  full_name: 'Sarah Chen',
  aliases: ['S. Chen', 'Sarah M. Chen'],
  company: 'Meridian Technologies',
  role_title: 'VP of Engineering',
  bio_summary: 'Sarah Chen is a seasoned technology leader with over 15 years of experience in software engineering and team management. She currently serves as VP of Engineering at Meridian Technologies, where she oversees a team of 120+ engineers across three continents. Prior to Meridian, she held senior engineering roles at DataStream Inc. and CloudForge Systems. Sarah holds a Master\'s degree in Computer Science from Stanford University and is a frequent speaker at technology conferences on topics including distributed systems and engineering culture.',
  public_profiles: [
    { platform: 'LinkedIn', url: 'https://linkedin.com/in/sarahchen', confidence: 'high' },
    { platform: 'GitHub', url: 'https://github.com/sarahchen', confidence: 'high' },
    { platform: 'Twitter', url: 'https://twitter.com/sarahchentech', confidence: 'medium' },
  ],
  social_links: [
    { platform: 'LinkedIn', url: 'https://linkedin.com/in/sarahchen' },
    { platform: 'GitHub', url: 'https://github.com/sarahchen' },
    { platform: 'Twitter', url: 'https://twitter.com/sarahchentech' },
    { platform: 'Personal Blog', url: 'https://sarahchen.dev' },
  ],
  mentions_and_articles: [
    { title: 'Building Resilient Engineering Teams at Scale', url: 'https://techcrunch.com/article/building-teams', source: 'TechCrunch', date: '2024-11-15', snippet: 'Sarah Chen, VP of Engineering at Meridian Technologies, discusses her approach to scaling engineering organizations across distributed teams...' },
    { title: 'Women in Tech Leadership Summit 2024 Speakers', url: 'https://witleadership.com/speakers', source: 'WIT Leadership', date: '2024-09-20', snippet: 'Featured speaker Sarah Chen will present on cultivating inclusive engineering cultures and mentorship programs...' },
    { title: 'Meridian Technologies Raises Series C', url: 'https://venturebeat.com/meridian-series-c', source: 'VentureBeat', date: '2024-07-08', snippet: 'The funding round values Meridian at $2.1 billion, with VP of Engineering Sarah Chen cited as a key driver of technical innovation...' },
  ],
  contact_info: { email: 'sarah.chen@meridiantech.com', phone: '', website: 'https://sarahchen.dev' },
  location: 'San Francisco, CA, United States',
  overall_confidence: 'high',
  confidence_breakdown: { identity: 'high', professional: 'high', social_presence: 'medium', contact: 'medium' },
  conflicting_info: ['Twitter handle may also belong to a different Sarah Chen based in New York', 'Some sources list her title as "SVP of Engineering" rather than "VP of Engineering"'],
  sources: [
    { url: 'https://linkedin.com/in/sarahchen', type: 'social_profile', reliability: 'high' },
    { url: 'https://meridiantech.com/team', type: 'company_page', reliability: 'high' },
    { url: 'https://techcrunch.com/article/building-teams', type: 'news_article', reliability: 'medium' },
    { url: 'https://github.com/sarahchen', type: 'social_profile', reliability: 'high' },
  ],
}

const SAMPLE_SESSIONS: SearchSession[] = [
  {
    id: 'sample-1',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    inputs: { name: 'Sarah Chen', email: '', company: 'Meridian Technologies', location: '', designation: 'VP of Engineering', additional_criteria: '' },
    results: SAMPLE_RESULTS,
    resultCount: 4,
    overallConfidence: 'high',
  },
  {
    id: 'sample-2',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    inputs: { name: 'James Kowalski', email: 'j.kowalski@nextera.io', company: 'NextEra Solutions', location: 'Austin, TX', designation: '', additional_criteria: '' },
    results: { ...SAMPLE_RESULTS, full_name: 'James Kowalski', company: 'NextEra Solutions', role_title: 'CTO', location: 'Austin, TX, United States', overall_confidence: 'medium', aliases: ['Jim Kowalski'] },
    resultCount: 3,
    overallConfidence: 'medium',
  },
]

// ===== HELPERS =====
function getConfidenceColor(confidence: string): string {
  const level = (confidence ?? '').toLowerCase()
  if (level === 'high') return 'bg-emerald-900/30 text-emerald-400 border-emerald-700'
  if (level === 'medium') return 'bg-amber-900/30 text-amber-400 border-amber-700'
  if (level === 'low') return 'bg-red-900/30 text-red-400 border-red-700'
  return 'bg-muted text-muted-foreground border-border'
}

function getConfidenceDot(confidence: string): string {
  const level = (confidence ?? '').toLowerCase()
  if (level === 'high') return 'bg-emerald-400'
  if (level === 'medium') return 'bg-amber-400'
  if (level === 'low') return 'bg-red-400'
  return 'bg-muted-foreground'
}

function getPlatformIcon(platform: string) {
  const p = (platform ?? '').toLowerCase()
  if (p.includes('linkedin')) return <FiLinkedin className="w-4 h-4" />
  if (p.includes('twitter') || p.includes('x.com')) return <FiTwitter className="w-4 h-4" />
  if (p.includes('github')) return <FiGithub className="w-4 h-4" />
  if (p.includes('mail') || p.includes('email')) return <FiMail className="w-4 h-4" />
  return <FiGlobe className="w-4 h-4" />
}

function parseResultData(raw: any): IntelligenceResult {
  let parsed = raw
  if (typeof parsed === 'string') {
    parsed = parseLLMJson(parsed)
  }
  if (parsed?.result && typeof parsed.result === 'object' && !Array.isArray(parsed.result)) {
    parsed = parsed.result
  }
  return {
    full_name: parsed?.full_name ?? '',
    aliases: Array.isArray(parsed?.aliases) ? parsed.aliases : [],
    company: parsed?.company ?? '',
    role_title: parsed?.role_title ?? '',
    bio_summary: parsed?.bio_summary ?? '',
    public_profiles: Array.isArray(parsed?.public_profiles) ? parsed.public_profiles : [],
    social_links: Array.isArray(parsed?.social_links) ? parsed.social_links : [],
    mentions_and_articles: Array.isArray(parsed?.mentions_and_articles) ? parsed.mentions_and_articles : [],
    contact_info: parsed?.contact_info ?? { email: '', phone: '', website: '' },
    location: parsed?.location ?? '',
    overall_confidence: parsed?.overall_confidence ?? 'unknown',
    confidence_breakdown: parsed?.confidence_breakdown ?? { identity: '', professional: '', social_presence: '', contact: '' },
    conflicting_info: Array.isArray(parsed?.conflicting_info) ? parsed.conflicting_info : [],
    sources: Array.isArray(parsed?.sources) ? parsed.sources : [],
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function countResults(data: IntelligenceResult): number {
  let count = 0
  if (data.full_name) count++
  count += (Array.isArray(data.public_profiles) ? data.public_profiles : []).length
  count += (Array.isArray(data.mentions_and_articles) ? data.mentions_and_articles : []).length
  count += (Array.isArray(data.sources) ? data.sources : []).length
  return count
}

// ===== ERROR BOUNDARY =====
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ===== SIDEBAR COMPONENT =====
function Sidebar({ currentView, onNavigate, sidebarOpen, onToggleSidebar, sessionCount }: {
  currentView: AppView
  onNavigate: (view: AppView) => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
  sessionCount: number
}) {
  const navItems = [
    { id: 'dashboard' as AppView, label: 'Dashboard', icon: <FiHome className="w-4 h-4" /> },
    { id: 'search' as AppView, label: 'New Search', icon: <FiPlus className="w-4 h-4" /> },
  ]

  return (
    <div className={cn("fixed left-0 top-0 h-full bg-card border-r border-border z-40 transition-all duration-200 flex flex-col", sidebarOpen ? "w-56" : "w-14")}>
      <div className="flex items-center justify-between p-3 border-b border-border">
        {sidebarOpen && <span className="text-sm font-semibold text-foreground tracking-wide">IntelliSearch</span>}
        <button onClick={onToggleSidebar} className="p-1.5 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
          {sidebarOpen ? <FiX className="w-4 h-4" /> : <FiMenu className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 py-2 px-2 space-y-1">
        {navItems.map((item) => (
          <button key={item.id} onClick={() => onNavigate(item.id)} className={cn("w-full flex items-center gap-3 px-2.5 py-2 text-sm transition-colors", currentView === item.id ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50")}>
            {item.icon}
            {sidebarOpen && <span>{item.label}</span>}
          </button>
        ))}
      </nav>
      <div className="px-2 pb-3">
        {sidebarOpen && (
          <div className="px-2.5 py-2 text-xs text-muted-foreground">
            <span>{sessionCount} saved {sessionCount === 1 ? 'session' : 'sessions'}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ===== LOADING SKELETON =====
function SearchLoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center gap-3 mb-6">
        <FiLoader className="w-5 h-5 text-muted-foreground animate-spin" />
        <div>
          <p className="text-sm font-medium text-foreground">Searching public sources...</p>
          <p className="text-xs text-muted-foreground mt-0.5">This may take 30-60 seconds as multiple agents coordinate the search.</p>
        </div>
      </div>
      <Card className="border border-border bg-card">
        <CardHeader className="pb-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border border-border bg-card">
          <CardContent className="pt-4 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
        <Card className="border border-border bg-card">
          <CardContent className="pt-4 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      </div>
      <Card className="border border-border bg-card">
        <CardContent className="pt-4 space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

// ===== CONFIDENCE BADGE =====
function ConfidenceBadge({ level, label }: { level: string; label?: string }) {
  const display = label ? `${label}: ${level}` : level
  return (
    <Badge variant="outline" className={cn("text-xs font-mono border", getConfidenceColor(level))}>
      <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5 inline-block", getConfidenceDot(level))} />
      {display}
    </Badge>
  )
}

// ===== RESULTS VIEW =====
function ResultsView({ data, inputs, searchDate, isReadOnly, onBack, onNewSearch }: {
  data: IntelligenceResult
  inputs: SearchInputs
  searchDate?: string
  isReadOnly?: boolean
  onBack: () => void
  onNewSearch: () => void
}) {
  const hasContactInfo = data.contact_info?.email || data.contact_info?.phone || data.contact_info?.website
  const aliases = Array.isArray(data.aliases) ? data.aliases : []
  const publicProfiles = Array.isArray(data.public_profiles) ? data.public_profiles : []
  const socialLinks = Array.isArray(data.social_links) ? data.social_links : []
  const mentions = Array.isArray(data.mentions_and_articles) ? data.mentions_and_articles : []
  const conflicting = Array.isArray(data.conflicting_info) ? data.conflicting_info : []
  const sources = Array.isArray(data.sources) ? data.sources : []
  const breakdown = data.confidence_breakdown ?? { identity: '', professional: '', social_presence: '', contact: '' }

  const inputSummaryItems = [
    { label: 'Name', value: inputs.name },
    { label: 'Email', value: inputs.email },
    { label: 'Company', value: inputs.company },
    { label: 'Location', value: inputs.location },
    { label: 'Designation', value: inputs.designation },
    { label: 'Criteria', value: inputs.additional_criteria },
  ].filter(item => item.value)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1.5 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
            <FiArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">{isReadOnly ? 'Search Results' : 'Intelligence Report'}</h2>
            {searchDate && (
              <p className="text-xs text-muted-foreground mt-0.5">
                <FiClock className="w-3 h-3 inline mr-1" />
                Searched {formatDistanceToNow(new Date(searchDate), { addSuffix: true })}
              </p>
            )}
          </div>
        </div>
        {!isReadOnly && (
          <Button variant="outline" size="sm" onClick={onNewSearch} className="text-xs">
            <FiPlus className="w-3.5 h-3.5 mr-1.5" />
            New Search
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left column: Input Summary */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="border border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Search Inputs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {inputSummaryItems.length > 0 ? inputSummaryItems.map((item, i) => (
                <div key={i}>
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                  <p className="text-sm text-foreground">{item.value}</p>
                </div>
              )) : (
                <p className="text-xs text-muted-foreground">No input data</p>
              )}
            </CardContent>
          </Card>

          {/* Overall Confidence */}
          <Card className="border border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Confidence</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <FiShield className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-foreground">Overall</span>
                <ConfidenceBadge level={data.overall_confidence ?? 'unknown'} />
              </div>
              <Separator />
              <div className="space-y-2">
                {breakdown.identity && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Identity</span>
                    <ConfidenceBadge level={breakdown.identity} />
                  </div>
                )}
                {breakdown.professional && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Professional</span>
                    <ConfidenceBadge level={breakdown.professional} />
                  </div>
                )}
                {breakdown.social_presence && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Social</span>
                    <ConfidenceBadge level={breakdown.social_presence} />
                  </div>
                )}
                {breakdown.contact && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Contact</span>
                    <ConfidenceBadge level={breakdown.contact} />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Results */}
        <div className="lg:col-span-3 space-y-4">
          {/* Identity Card */}
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-secondary flex items-center justify-center">
                    <FiUser className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{data.full_name || 'Unknown'}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-0.5">
                      {data.role_title && <span>{data.role_title}</span>}
                      {data.role_title && data.company && <span className="text-muted-foreground/50">at</span>}
                      {data.company && <span className="font-medium">{data.company}</span>}
                    </CardDescription>
                  </div>
                </div>
                <ConfidenceBadge level={data.overall_confidence ?? 'unknown'} />
              </div>
            </CardHeader>
            {(data.location || aliases.length > 0) && (
              <CardContent className="pt-0 space-y-2">
                {data.location && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FiMapPin className="w-3.5 h-3.5" />
                    <span>{data.location}</span>
                  </div>
                )}
                {aliases.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">Also known as:</span>
                    {aliases.map((alias, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{alias}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* Bio Summary */}
          {data.bio_summary && (
            <Card className="border border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Biography</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(data.bio_summary)}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Accordion Sections */}
          <Accordion type="multiple" defaultValue={['profiles', 'mentions']} className="space-y-2">
            {/* Public Profiles & Social Links */}
            {(publicProfiles.length > 0 || socialLinks.length > 0) && (
              <AccordionItem value="profiles" className="border border-border bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiLink className="w-4 h-4 text-muted-foreground" />
                    <span>Public Profiles & Social Links</span>
                    <Badge variant="secondary" className="text-xs ml-2">{publicProfiles.length + socialLinks.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    {publicProfiles.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Profiles</span>
                        {publicProfiles.map((profile, i) => (
                          <div key={i} className="flex items-center justify-between py-1.5 px-2 bg-secondary/30">
                            <div className="flex items-center gap-2.5">
                              {getPlatformIcon(profile.platform ?? '')}
                              <span className="text-sm text-foreground">{profile.platform ?? 'Unknown'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {profile.confidence && <ConfidenceBadge level={profile.confidence} />}
                              {profile.url && (
                                <a href={profile.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                                  <FiExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {socialLinks.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Social Links</span>
                        {socialLinks.map((link, i) => (
                          <div key={i} className="flex items-center justify-between py-1.5 px-2 bg-secondary/30">
                            <div className="flex items-center gap-2.5">
                              {getPlatformIcon(link.platform ?? '')}
                              <span className="text-sm text-foreground">{link.platform ?? 'Unknown'}</span>
                            </div>
                            {link.url && (
                              <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                                <span className="max-w-[200px] truncate">{link.url}</span>
                                <FiExternalLink className="w-3 h-3 flex-shrink-0" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Mentions & Articles */}
            {mentions.length > 0 && (
              <AccordionItem value="mentions" className="border border-border bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiDatabase className="w-4 h-4 text-muted-foreground" />
                    <span>Mentions & Articles</span>
                    <Badge variant="secondary" className="text-xs ml-2">{mentions.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    {mentions.map((article, i) => (
                      <div key={i} className="p-3 bg-secondary/30 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            {article.url ? (
                              <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1.5">
                                <span className="truncate">{article.title || 'Untitled'}</span>
                                <FiExternalLink className="w-3 h-3 flex-shrink-0" />
                              </a>
                            ) : (
                              <span className="text-sm font-medium text-foreground">{article.title || 'Untitled'}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {article.source && <span className="font-medium">{article.source}</span>}
                          {article.date && (
                            <span className="flex items-center gap-1">
                              <FiClock className="w-3 h-3" />
                              {article.date}
                            </span>
                          )}
                        </div>
                        {article.snippet && (
                          <p className="text-xs text-muted-foreground leading-relaxed mt-1">{article.snippet}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Contact Information */}
            {hasContactInfo && (
              <AccordionItem value="contact" className="border border-border bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiMail className="w-4 h-4 text-muted-foreground" />
                    <span>Contact Information</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2">
                    {data.contact_info?.email && (
                      <div className="flex items-center gap-2.5 py-1.5 px-2 bg-secondary/30">
                        <FiMail className="w-4 h-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground w-16">Email</span>
                        <a href={`mailto:${data.contact_info.email}`} className="text-sm text-foreground hover:text-primary transition-colors">{data.contact_info.email}</a>
                      </div>
                    )}
                    {data.contact_info?.phone && (
                      <div className="flex items-center gap-2.5 py-1.5 px-2 bg-secondary/30">
                        <FiPhone className="w-4 h-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground w-16">Phone</span>
                        <span className="text-sm text-foreground">{data.contact_info.phone}</span>
                      </div>
                    )}
                    {data.contact_info?.website && (
                      <div className="flex items-center gap-2.5 py-1.5 px-2 bg-secondary/30">
                        <FiGlobe className="w-4 h-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground w-16">Website</span>
                        <a href={data.contact_info.website} target="_blank" rel="noopener noreferrer" className="text-sm text-foreground hover:text-primary transition-colors flex items-center gap-1">
                          {data.contact_info.website}
                          <FiExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Location */}
            {data.location && (
              <AccordionItem value="location" className="border border-border bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiMapPin className="w-4 h-4 text-muted-foreground" />
                    <span>Location</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="py-1.5 px-2 bg-secondary/30">
                    <p className="text-sm text-foreground">{data.location}</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Aliases */}
            {aliases.length > 0 && (
              <AccordionItem value="aliases" className="border border-border bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiUser className="w-4 h-4 text-muted-foreground" />
                    <span>Known Aliases</span>
                    <Badge variant="secondary" className="text-xs ml-2">{aliases.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-wrap gap-2">
                    {aliases.map((alias, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{alias}</Badge>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Conflicting Information */}
            {conflicting.length > 0 && (
              <AccordionItem value="conflicting" className="border border-amber-700/30 bg-card px-4">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <FiAlertCircle className="w-4 h-4 text-amber-400" />
                    <span className="text-amber-400">Conflicting Information</span>
                    <Badge variant="outline" className="text-xs ml-2 border-amber-700 text-amber-400">{conflicting.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2">
                    {conflicting.map((info, i) => (
                      <div key={i} className="flex items-start gap-2 py-1.5 px-2 bg-amber-900/10">
                        <FiAlertCircle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-muted-foreground">{info}</p>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>

          {/* Sources */}
          {sources.length > 0 && (
            <Card className="border border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FiCheckCircle className="w-4 h-4 text-muted-foreground" />
                  Sources ({sources.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {sources.map((source, i) => (
                    <TooltipProvider key={i}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {source.url ? (
                            <a href={source.url} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors hover:bg-accent", getConfidenceColor(source.reliability ?? ''))}>
                              <FiExternalLink className="w-3 h-3" />
                              <span className="max-w-[150px] truncate">{source.type || 'source'}</span>
                            </a>
                          ) : (
                            <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border", getConfidenceColor(source.reliability ?? ''))}>
                              <span>{source.type || 'source'}</span>
                            </span>
                          )}
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">Reliability: {source.reliability || 'unknown'}</p>
                          {source.url && <p className="text-xs truncate max-w-[250px]">{source.url}</p>}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

// ===== MAIN PAGE =====
export default function Page() {
  // State
  const [currentView, setCurrentView] = useState<AppView>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [sampleDataOn, setSampleDataOn] = useState(false)
  const [sessions, setSessions] = useState<SearchSession[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // Search form state
  const [formData, setFormData] = useState<SearchInputs>({
    name: '', email: '', company: '', location: '', designation: '', additional_criteria: '',
  })
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [searchResult, setSearchResult] = useState<IntelligenceResult | null>(null)
  const [searchInputsSnapshot, setSearchInputsSnapshot] = useState<SearchInputs | null>(null)
  const [validationMsg, setValidationMsg] = useState<string | null>(null)

  // Agent activity
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Load sessions from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setSessions(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Save sessions to localStorage
  const saveSessions = useCallback((newSessions: SearchSession[]) => {
    setSessions(newSessions)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSessions))
    } catch {
      // ignore
    }
  }, [])

  // Navigation
  const navigate = useCallback((view: AppView) => {
    setCurrentView(view)
    setSearchError(null)
    setValidationMsg(null)
    if (view === 'search') {
      setSearchResult(null)
      setSearchInputsSnapshot(null)
    }
  }, [])

  // Get displayed sessions
  const displayedSessions = useMemo(() => {
    if (sampleDataOn && sessions.length === 0) return SAMPLE_SESSIONS
    return sessions
  }, [sampleDataOn, sessions])

  // Form validation
  const hasAnyInput = formData.name || formData.email || formData.company || formData.location || formData.designation || formData.additional_criteria

  // Email validation
  const isEmailValid = !formData.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)

  // Handle search
  const handleSearch = useCallback(async () => {
    setValidationMsg(null)
    setSearchError(null)

    if (!hasAnyInput) {
      setValidationMsg('Please fill in at least one field to start a search.')
      return
    }
    if (!isEmailValid) {
      setValidationMsg('Please enter a valid email address or leave the field empty.')
      return
    }

    // Build message
    const parts: string[] = ['Search for the following person/entity:']
    if (formData.name) parts.push(`Name: ${formData.name}`)
    if (formData.email) parts.push(`Email: ${formData.email}`)
    if (formData.company) parts.push(`Company: ${formData.company}`)
    if (formData.location) parts.push(`Location: ${formData.location}`)
    if (formData.designation) parts.push(`Designation: ${formData.designation}`)
    if (formData.additional_criteria) parts.push(`Additional Criteria: ${formData.additional_criteria}`)
    parts.push('')
    parts.push('Please coordinate the search through query expansion, web research, and data structuring to produce a comprehensive intelligence report.')
    const message = parts.join('\n')

    setSearchInputsSnapshot({ ...formData })
    setSearchLoading(true)
    setActiveAgentId(MANAGER_AGENT_ID)
    setCurrentView('results')

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      setActiveAgentId(null)

      if (result.success) {
        const data = parseResultData(result?.response?.result)
        setSearchResult(data)

        // Save session
        const session: SearchSession = {
          id: generateUUID(),
          timestamp: new Date().toISOString(),
          inputs: { ...formData },
          results: data,
          resultCount: countResults(data),
          overallConfidence: data.overall_confidence ?? 'unknown',
        }
        const updated = [session, ...sessions]
        saveSessions(updated)
      } else {
        setSearchError(result?.error ?? result?.response?.message ?? 'Search failed. Please try again.')
      }
    } catch (err) {
      setActiveAgentId(null)
      setSearchError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setSearchLoading(false)
      setActiveAgentId(null)
    }
  }, [formData, hasAnyInput, isEmailValid, sessions, saveSessions])

  // Clear form
  const clearForm = useCallback(() => {
    setFormData({ name: '', email: '', company: '', location: '', designation: '', additional_criteria: '' })
    setValidationMsg(null)
    setSearchError(null)
  }, [])

  // Delete session
  const handleDeleteSession = useCallback((id: string) => {
    const updated = sessions.filter(s => s.id !== id)
    saveSessions(updated)
    setDeleteConfirmId(null)
    if (selectedSessionId === id) {
      setSelectedSessionId(null)
      setCurrentView('dashboard')
    }
  }, [sessions, saveSessions, selectedSessionId])

  // View session
  const viewSession = useCallback((id: string) => {
    setSelectedSessionId(id)
    setCurrentView('session-detail')
  }, [])

  // Get selected session
  const selectedSession = useMemo(() => {
    return displayedSessions.find(s => s.id === selectedSessionId) ?? null
  }, [displayedSessions, selectedSessionId])

  // Sample data toggle effect for search form
  useEffect(() => {
    if (sampleDataOn && currentView === 'search' && !hasAnyInput) {
      setFormData({
        name: 'Sarah Chen',
        email: '',
        company: 'Meridian Technologies',
        location: '',
        designation: 'VP of Engineering',
        additional_criteria: '',
      })
    }
  }, [sampleDataOn, currentView])

  const sidebarWidth = sidebarOpen ? 'pl-56' : 'pl-14'

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        {/* Sidebar */}
        <Sidebar
          currentView={currentView}
          onNavigate={navigate}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          sessionCount={displayedSessions.length}
        />

        {/* Main Content */}
        <div className={cn("transition-all duration-200 min-h-screen", sidebarWidth)}>
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b border-border">
            <div className="flex items-center justify-between px-6 py-3">
              <div>
                <h1 className="text-base font-semibold text-foreground tracking-wide">IntelliSearch</h1>
                <p className="text-xs text-muted-foreground">Open Source Intelligence Platform</p>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="px-6 py-5">
            <ScrollArea className="h-[calc(100vh-8rem)]">
              <div className="max-w-5xl mx-auto pb-8">
                {/* ===== DASHBOARD VIEW ===== */}
                {currentView === 'dashboard' && (
                  <div className="space-y-6">
                    {/* Hero */}
                    <div className="py-8">
                      <h2 className="text-2xl font-bold text-foreground mb-2">Intelligence at your fingertips</h2>
                      <p className="text-sm text-muted-foreground max-w-lg mb-5">Search for any person or entity across public sources. IntelliSearch coordinates multiple AI agents to deliver structured, verified intelligence reports.</p>
                      <Button onClick={() => navigate('search')} className="gap-2">
                        <FiSearch className="w-4 h-4" />
                        New Search
                      </Button>
                    </div>

                    <Separator />

                    {/* Session History */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">Search History</h3>
                        <span className="text-xs text-muted-foreground">{displayedSessions.length} {displayedSessions.length === 1 ? 'session' : 'sessions'}</span>
                      </div>

                      {displayedSessions.length === 0 ? (
                        <Card className="border border-border bg-card">
                          <CardContent className="py-12 text-center">
                            <FiSearch className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground mb-1">No searches yet.</p>
                            <p className="text-xs text-muted-foreground mb-4">Start your first search to build your intelligence history.</p>
                            <Button variant="outline" size="sm" onClick={() => navigate('search')} className="gap-1.5">
                              <FiPlus className="w-3.5 h-3.5" />
                              Start First Search
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="space-y-2">
                          {displayedSessions.map((session) => {
                            const inputParts: string[] = []
                            if (session.inputs?.name) inputParts.push(session.inputs.name)
                            if (session.inputs?.company) inputParts.push(session.inputs.company)
                            if (session.inputs?.designation) inputParts.push(session.inputs.designation)
                            const inputSummary = inputParts.length > 0 ? inputParts.join(' / ') : 'Search'

                            return (
                              <Card key={session.id} className="border border-border bg-card hover:bg-accent/30 transition-colors cursor-pointer group">
                                <CardContent className="py-3 px-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1 min-w-0" onClick={() => viewSession(session.id)}>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-medium text-foreground truncate">{inputSummary}</span>
                                        <ConfidenceBadge level={session.overallConfidence ?? 'unknown'} />
                                      </div>
                                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                          <FiClock className="w-3 h-3" />
                                          {(() => {
                                            try {
                                              return formatDistanceToNow(new Date(session.timestamp), { addSuffix: true })
                                            } catch {
                                              return session.timestamp ?? 'Unknown date'
                                            }
                                          })()}
                                        </span>
                                        <span>{session.resultCount ?? 0} results</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 ml-2">
                                      <button onClick={() => viewSession(session.id)} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors">
                                        <FiChevronRight className="w-4 h-4" />
                                      </button>
                                      {deleteConfirmId === session.id ? (
                                        <div className="flex items-center gap-1">
                                          <Button variant="destructive" size="sm" className="h-7 text-xs px-2" onClick={(e) => { e.stopPropagation(); handleDeleteSession(session.id) }}>
                                            Delete
                                          </Button>
                                          <Button variant="outline" size="sm" className="h-7 text-xs px-2" onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null) }}>
                                            Cancel
                                          </Button>
                                        </div>
                                      ) : (
                                        <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(session.id) }} className="p-1.5 text-muted-foreground hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                                          <FiTrash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Agent Info */}
                    <Separator />
                    <Card className="border border-border bg-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                          <FiActivity className="w-3.5 h-3.5" />
                          Agent Pipeline
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {[
                            { name: 'Search Orchestrator', desc: 'Coordinates all agents', id: MANAGER_AGENT_ID },
                            { name: 'Query Expansion', desc: 'Expands search parameters', id: 'sub-1' },
                            { name: 'Web Research', desc: 'Searches public sources', id: 'sub-2' },
                            { name: 'Data Structuring', desc: 'Structures results', id: 'sub-3' },
                          ].map((agent) => (
                            <div key={agent.id} className={cn("px-3 py-2 border", activeAgentId === agent.id ? "border-emerald-700 bg-emerald-900/10" : "border-border bg-secondary/20")}>
                              <div className="flex items-center gap-2">
                                <span className={cn("w-1.5 h-1.5 rounded-full", activeAgentId === agent.id ? "bg-emerald-400 animate-pulse" : "bg-muted-foreground/30")} />
                                <span className="text-xs font-medium text-foreground">{agent.name}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 ml-3.5">{agent.desc}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ===== SEARCH VIEW ===== */}
                {currentView === 'search' && (
                  <div className="max-w-xl mx-auto space-y-6">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground mb-1">New Search</h2>
                      <p className="text-sm text-muted-foreground">Enter search parameters below. At least one field is required.</p>
                    </div>

                    <Card className="border border-border bg-card">
                      <CardContent className="pt-5 space-y-4">
                        {/* Name */}
                        <div className="space-y-1.5">
                          <Label htmlFor="name" className="text-xs text-muted-foreground uppercase tracking-wider">Name</Label>
                          <Input id="name" placeholder="Full name or partial name" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} />
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                          <Label htmlFor="email" className="text-xs text-muted-foreground uppercase tracking-wider">Email</Label>
                          <Input id="email" type="email" placeholder="email@example.com" value={formData.email} onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} className={cn(!isEmailValid && "border-red-500")} />
                          {!isEmailValid && <p className="text-xs text-red-400">Please enter a valid email address.</p>}
                        </div>

                        {/* Company */}
                        <div className="space-y-1.5">
                          <Label htmlFor="company" className="text-xs text-muted-foreground uppercase tracking-wider">Company</Label>
                          <Input id="company" placeholder="Company or organization" value={formData.company} onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))} />
                        </div>

                        {/* Location */}
                        <div className="space-y-1.5">
                          <Label htmlFor="location" className="text-xs text-muted-foreground uppercase tracking-wider">Location</Label>
                          <Input id="location" placeholder="City, country, or region" value={formData.location} onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))} />
                        </div>

                        {/* Designation */}
                        <div className="space-y-1.5">
                          <Label htmlFor="designation" className="text-xs text-muted-foreground uppercase tracking-wider">Designation</Label>
                          <Input id="designation" placeholder="Job title or role" value={formData.designation} onChange={(e) => setFormData(prev => ({ ...prev, designation: e.target.value }))} />
                        </div>

                        {/* Additional Criteria */}
                        <div className="space-y-1.5">
                          <Label htmlFor="criteria" className="text-xs text-muted-foreground uppercase tracking-wider">Additional Criteria</Label>
                          <Textarea id="criteria" placeholder="Any other information that may help narrow the search..." value={formData.additional_criteria} onChange={(e) => setFormData(prev => ({ ...prev, additional_criteria: e.target.value }))} rows={3} />
                        </div>

                        {/* Validation / Error Messages */}
                        {validationMsg && (
                          <div className="flex items-center gap-2 text-amber-400 text-xs py-1.5 px-2 bg-amber-900/10 border border-amber-700/30">
                            <FiAlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{validationMsg}</span>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-3 pt-2">
                          <Button onClick={handleSearch} disabled={searchLoading} className="flex-1 gap-2">
                            {searchLoading ? (
                              <>
                                <FiLoader className="w-4 h-4 animate-spin" />
                                Searching...
                              </>
                            ) : (
                              <>
                                <FiSearch className="w-4 h-4" />
                                Start Search
                              </>
                            )}
                          </Button>
                          <Button variant="outline" onClick={clearForm} disabled={searchLoading}>
                            Clear All
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ===== RESULTS VIEW ===== */}
                {currentView === 'results' && (
                  <div>
                    {searchLoading ? (
                      <SearchLoadingSkeleton />
                    ) : searchError ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <button onClick={() => navigate('search')} className="p-1.5 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
                            <FiArrowLeft className="w-4 h-4" />
                          </button>
                          <h2 className="text-lg font-semibold text-foreground">Search Failed</h2>
                        </div>
                        <Card className="border border-red-700/30 bg-card">
                          <CardContent className="py-8 text-center">
                            <FiAlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
                            <p className="text-sm text-red-400 mb-1">Unable to complete the search</p>
                            <p className="text-xs text-muted-foreground mb-4 max-w-md mx-auto">{searchError}</p>
                            <div className="flex items-center justify-center gap-3">
                              <Button onClick={handleSearch} className="gap-1.5">
                                <FiSearch className="w-3.5 h-3.5" />
                                Retry Search
                              </Button>
                              <Button variant="outline" onClick={() => navigate('search')}>
                                Modify Search
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    ) : searchResult && searchInputsSnapshot ? (
                      <ResultsView
                        data={searchResult}
                        inputs={searchInputsSnapshot}
                        onBack={() => navigate('dashboard')}
                        onNewSearch={() => { clearForm(); navigate('search') }}
                      />
                    ) : sampleDataOn ? (
                      <ResultsView
                        data={SAMPLE_RESULTS}
                        inputs={{ name: 'Sarah Chen', email: '', company: 'Meridian Technologies', location: '', designation: 'VP of Engineering', additional_criteria: '' }}
                        onBack={() => navigate('dashboard')}
                        onNewSearch={() => navigate('search')}
                      />
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-sm text-muted-foreground">No results to display. Start a new search.</p>
                        <Button variant="outline" size="sm" onClick={() => navigate('search')} className="mt-3 gap-1.5">
                          <FiSearch className="w-3.5 h-3.5" />
                          New Search
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* ===== SESSION DETAIL VIEW ===== */}
                {currentView === 'session-detail' && (
                  <div>
                    {selectedSession ? (
                      <ResultsView
                        data={selectedSession.results}
                        inputs={selectedSession.inputs}
                        searchDate={selectedSession.timestamp}
                        isReadOnly
                        onBack={() => navigate('dashboard')}
                        onNewSearch={() => { clearForm(); navigate('search') }}
                      />
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-sm text-muted-foreground mb-3">Session not found.</p>
                        <Button variant="outline" size="sm" onClick={() => navigate('dashboard')}>
                          <FiArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                          Back to Dashboard
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
