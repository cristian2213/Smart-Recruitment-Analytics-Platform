import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { Job, Link as PaginationLink } from '@/types'
import { Link, router, useForm } from '@inertiajs/react'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  DollarSign,
  Globe,
  MapPin,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'

interface JobListingProps {
  jobs: {
    data: Job[]
    links: PaginationLink[]
  }
  filters: {
    search?: string
    location?: string
    placement?: string
  }
}

export default function JobListing({ jobs, filters }: JobListingProps) {
  const [selectedJob, setSelectedJob] = useState<Job | null>(
    jobs.data.length > 0 ? jobs.data[0] : null,
  )

  // Update selected job when data changes (e.g. pagination or filtering)
  useEffect(() => {
    if (jobs.data.length > 0) {
      // Keep selected job if it exists in the new list, otherwise pick first
      const exists = jobs.data.find((j) => j.id === selectedJob?.id)
      if (!exists) {
        setSelectedJob(jobs.data[0])
      } else {
        setSelectedJob(exists)
      }
    } else {
      setSelectedJob(null)
    }
  }, [jobs.data])

  const { data, setData, get, processing } = useForm({
    search: filters.search || '',
    location: filters.location || '',
    placement: filters.placement || 'all',
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    get(route('job-listing.index'), {
      preserveState: true,
      preserveScroll: true,
    })
  }

  const clearFilters = () => {
    setData({
      search: '',
      location: '',
      placement: 'all',
    })
    // We need to actually trigger the route visit after clearing state,
    // or better, just visit directly with empty params.
    router.visit(route('job-listing.index'))
  }

  // Mobile drawer/view state could be handled here if we want a separate view for mobile
  // For now, we'll use CSS hidden/block for responsive layout or simple conditional.
  // A simple way for mobile: show list, if item clicked -> show detail (overlay).
  const [showMobileDetail, setShowMobileDetail] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      {/* Header & Filters */}
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Find Your Next Role
            </h1>
            <p className="mt-1 text-muted-foreground text-slate-500">
              Browse our open positions and start your career journey.
            </p>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="mb-6 rounded-lg border bg-background p-4 shadow-sm">
          <form
            onSubmit={handleSearch}
            className="grid gap-4 md:grid-cols-12 md:items-end"
          >
            <div className="col-span-12 md:col-span-4 lg:col-span-5">
              <label className="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Search
              </label>
              <div className="relative mt-1.5 cursor-pointer">
                <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Job title, keywords, or company"
                  className="pl-9"
                  value={data.search}
                  onChange={(e) => setData('search', e.target.value)}
                />
              </div>
            </div>

            <div className="col-span-12 md:col-span-3 lg:col-span-3">
              <label className="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Location
              </label>
              <div className="relative mt-1.5">
                <MapPin className="absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="City, state, or zip"
                  className="pl-9"
                  value={data.location}
                  onChange={(e) => setData('location', e.target.value)}
                />
              </div>
            </div>

            <div className="col-span-12 md:col-span-3 lg:col-span-2">
              <label className="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Placement
              </label>
              <div className="mt-1.5">
                <Select
                  value={data.placement}
                  onValueChange={(val) => setData('placement', val)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Work Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any Type</SelectItem>
                    <SelectItem value="remote">Remote</SelectItem>
                    <SelectItem value="onsite">On-site</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="col-span-12 flex gap-2 md:col-span-2 lg:col-span-2">
              <Button type="submit" className="w-full" disabled={processing}>
                {processing ? 'Searching...' : 'Search'}
              </Button>
              {(filters.search || filters.location || filters.placement) && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={clearFilters}
                  title="Clear filters"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </div>

        {/* Main Content Area */}
        <div className="relative grid h-[calc(100vh-300px)] min-h-[600px] grid-cols-1 overflow-hidden rounded-xl border bg-white shadow-sm md:grid-cols-12 lg:h-[calc(100vh-250px)]">
          {/* Left Column: Job List */}
          <div
            className={cn(
              'flex flex-col border-r bg-white md:col-span-4 lg:col-span-4',
              showMobileDetail ? 'hidden md:flex' : 'flex',
            )}
          >
            <div className="border-b bg-muted/30 p-4">
              <h2 className="font-semibold text-slate-900">
                {jobs.data.length} Jobs Found
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              <div className="space-y-2">
                {jobs.data.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => {
                      setSelectedJob(job)
                      setShowMobileDetail(true)
                    }}
                    className={cn(
                      'group cursor-pointer rounded-lg border p-4 transition-all hover:shadow-md',
                      selectedJob?.id === job.id
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'bg-white hover:border-slate-300',
                    )}
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <h3 className="line-clamp-1 font-semibold text-slate-900">
                        {job.title}
                      </h3>
                      {job.created_at && (
                        <span className="shrink-0 text-xs text-slate-400">
                          {/* Simple date formatting if needed, typically handled by helper */}
                          {new Date(job.created_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="mb-3 flex flex-wrap gap-2">
                      <Badge variant="secondary" className="text-xs font-normal">
                        {job.placement}
                      </Badge>
                      <Badge variant="outline" className="text-xs font-normal">
                        {job.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Building2 className="h-3.5 w-3.5" />
                      <span className="truncate">Techno Inc.</span>{' '}
                      {/* Placeholder for company */}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      <span className="truncate">{job.location}</span>
                    </div>
                  </div>
                ))}

                {jobs.data.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
                    <Briefcase className="mb-2 h-10 w-10 opacity-20" />
                    <p>No jobs found matching your criteria.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Pagination */}
            {jobs.links.length > 3 && (
              <div className="border-t bg-background p-4">
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {jobs.links.map((link, i) => (
                    <Link
                      key={i}
                      href={link.url || '#'}
                      className={cn(
                        'rounded-md px-3 py-1 text-sm transition-colors',
                        link.active
                          ? 'bg-primary font-medium text-primary-foreground'
                          : 'text-slate-600 hover:bg-muted',
                        !link.url && 'pointer-events-none opacity-50',
                      )}
                      preserveState
                      preserveScroll
                      dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Job Detail */}
          <div
            className={cn(
              'bg-slate-50 md:col-span-8 md:block lg:col-span-8',
              showMobileDetail ? 'block' : 'hidden',
            )}
          >
            {selectedJob ? (
              <div className="flex h-full flex-col overflow-hidden">
                {/* Mobile Back Button */}
                <div className="flex items-center border-b bg-background p-4 md:hidden">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMobileDetail(false)}
                  >
                    ← Back to List
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <div className="border-b bg-background p-6 md:p-8">
                    <div className="mb-6">
                      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
                        {selectedJob.title}
                      </h1>
                      <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="h-4 w-4 text-slate-400" />
                          <span>Techno Inc.</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-slate-400" />
                          <span>{selectedJob.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Globe className="h-4 w-4 text-slate-400" />
                          <span className="capitalize">{selectedJob.placement}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-4 w-4 text-slate-400" />
                          <span>{selectedJob.salary}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button size="lg" className="w-full md:w-auto">
                        Apply Now
                      </Button>
                      <Button variant="outline" size="lg" className="w-full md:w-auto">
                        Save Job
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-8 p-6 md:p-8">
                    <section>
                      <h3 className="mb-3 text-lg font-semibold text-slate-900">
                        About the Role
                      </h3>
                      <div className="prose max-w-none text-slate-600 prose-slate">
                        <p>{selectedJob.description}</p>
                      </div>
                    </section>

                    <section>
                      <h3 className="mb-3 text-lg font-semibold text-slate-900">
                        Required Skills
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedJob.skills.split(',').map((skill, index) => (
                          <Badge key={index} variant="secondary" className="px-3 py-1">
                            {skill.trim()}
                          </Badge>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-slate-500">
                <div className="mb-4 rounded-full bg-slate-100 p-6">
                  <CheckCircle2 className="h-12 w-12 text-slate-300" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">
                  Select a job to view details
                </h3>
                <p className="max-w-xs">
                  Click on any job card from the list on the left to view complete job
                  description and requirements.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
