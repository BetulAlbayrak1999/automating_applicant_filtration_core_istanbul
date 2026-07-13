'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

interface Course {
  id: string;
  name: string;
  description: string | null;
  targetCandidateCount: number;
  status: string;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);

  useEffect(() => {
    api<Course[]>('/api/courses')
      .then(setCourses)
      .catch(() => setCourses([]));
  }, []);

  return (
    <div>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Courses</h1>
          <p className="mt-1 text-sm text-ink-600">Manage screening pipelines per course.</p>
        </div>
        <Button>New course</Button>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses === null && <p className="text-sm text-ink-400">Loading…</p>}
        {courses?.length === 0 && (
          <div className="card col-span-full p-10 text-center">
            <p className="text-sm text-ink-600">
              No courses yet. Create your first course to begin.
            </p>
          </div>
        )}
        {courses?.map((course) => (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="card p-5 transition hover:shadow-lift"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-ink-900">{course.name}</h3>
              <span className="pill bg-brand-50 capitalize text-brand-700">{course.status}</span>
            </div>
            {course.description && (
              <p className="mt-2 line-clamp-2 text-sm text-ink-600">{course.description}</p>
            )}
            <p className="mt-4 text-xs text-ink-400">
              Target finalists: {course.targetCandidateCount}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
