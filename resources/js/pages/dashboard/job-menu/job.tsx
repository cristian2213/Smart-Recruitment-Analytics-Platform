import { DynamicForm } from '@/components/dynamic-form'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import Editor from '@/components/ui/editor'
import AppLayout from '@/layouts/app-layout'
import { handleHttpErrors, handleHttpSuccess } from '@/lib/http'
import { type BreadcrumbItem, type JobFormOptions, type User } from '@/types'
import { Head, router } from '@inertiajs/react'
import { useMemo, useState } from 'react'
import { UseFormReturn } from 'react-hook-form'
import {
  updateFormInputs as jobInputs,
  updateJobValidation as jobUpdateSchema,
} from './forms'

interface JobProps {
  job: JobFormOptions
  edit?: boolean
  formOptions: {
    recruiters: Pick<User, 'id' | 'name' | 'last_name'>[]
  }
}

export default function Job({ job, edit, formOptions }: JobProps) {
  const [description, setDescription] = useState(job?.description || '')

  const breadcrumbs: BreadcrumbItem[] = useMemo(
    () => [
      {
        title: 'Job',
        href: '/dashboard/jobs',
      },
      {
        title: edit ? 'Edit' : 'Create',
        href: edit ? `/dashboard/jobs/${job.id}/edit` : '',
      },
    ],
    [job, edit],
  )

  const jobMapped = useMemo(() => {
    if (edit === true)
      return {
        ...job,
        recruiter_id: String(job.recruiter_id),
      }

    return {
      title: '',
      description: '',
      skills: '',
      location: '',
      salary: '',
      status: 'draft',
      placement: 'remote',
      recruiter_id: '',
    }
  }, [job, edit])

  const jobInputsMapped = useMemo(() => {
    return jobInputs.map((input) => {
      if (input.name === 'recruiter_id') {
        return {
          ...input,
          options: formOptions.recruiters.map((recruiter) => ({
            value: String(recruiter.id),
            label: `${recruiter.id}-${recruiter.last_name}`,
          })),
        }
      }
      return input
    })
  }, [formOptions.recruiters])

  const handleSubmit = (data: JobFormOptions, form: UseFormReturn) => {
    const payload: Partial<JobFormOptions> = {
      title: data.title,
      description,
      skills: data.skills
        .split(',')
        .map((skill) => skill.trim())
        .join(','),
      location: data.location,
      salary: data.salary,
      status: data.status,
      placement: data.placement,
      recruiter_id: data.recruiter_id,
    }

    if (edit) {
      payload.id = job.id

      if (JSON.stringify(description) === JSON.stringify(job.description)) {
        delete payload.description
      }

      router.put(route('dashboard.jobs.update', job.id), payload, {
        preserveState: true,
        replace: true,
        onSuccess: (res) => {
          handleHttpSuccess(res)
        },
        onError: (errors) => {
          handleHttpErrors(errors, (key, error) =>
            form.setError(key, {
              message: error,
            }),
          )
        },
      })
      return
    }

    router.post(route('dashboard.jobs.store'), payload, {
      preserveState: true,
      replace: true,
      onSuccess: (res) => {
        handleHttpSuccess(res)
      },
      onError: (errors) => {
        handleHttpErrors(errors, (key, error) =>
          form.setError(key, {
            message: error,
          }),
        )
      },
    })
  }

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Job" />

      <div className="gap- flex flex-col gap-4 p-4 lg:max-h-[calc(100vh-5rem)] lg:flex-row lg:px-12 lg:py-8 xl:gap-16">
        <Card className="h-fit overflow-y-auto px-2 py-6 lg:w-[35%] 2xl:px-6 2xl:py-12">
          <CardHeader className="gap-4">
            <CardTitle className="text-center text-3xl">Job Description</CardTitle>
            <CardDescription className="text-lg">
              Enter each field as you wish, remember that these fields are required to
              automate the job application process.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DynamicForm
              inputs={jobInputsMapped}
              schema={jobUpdateSchema}
              defaultValues={jobMapped}
              onSubmit={handleSubmit}
              htmlProps={{ className: 'grid grid-cols-2 gap-6' }}
            />
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              className="mx-auto w-2/3 cursor-pointer"
              form="dynamic-form"
            >
              {edit ? 'Update' : 'Create'}
            </Button>
          </CardFooter>
        </Card>

        <div className="flex h-full w-full flex-col overflow-y-auto lg:w-[65%]">
          <Editor
            value={description}
            onChange={setDescription}
            placeholder="Enter job description..."
          />
        </div>
      </div>
    </AppLayout>
  )
}
