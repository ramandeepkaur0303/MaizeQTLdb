import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

interface Props {
  eyebrow?: string
  title: string
  subtitle?: string
  image?: string
  variant?: 'cover' | 'side'
  children?: ReactNode
}

/** Page header: breadcrumb, title and a short plain description of what the page is for. */
export default function PageHero({ eyebrow, title, subtitle, children }: Props) {
  return (
    <header className="mb-8">
      <nav className="flex items-center gap-1 text-sm text-wheat-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-green-700">Home</Link>
        {eyebrow && <><ChevronRight className="h-3.5 w-3.5" /><span>{eyebrow}</span></>}
        <ChevronRight className="h-3.5 w-3.5" /><span className="font-medium text-wheat-700">{title}</span>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-wheat-900 sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 max-w-3xl text-base leading-relaxed text-wheat-600">{subtitle}</p>}
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}
