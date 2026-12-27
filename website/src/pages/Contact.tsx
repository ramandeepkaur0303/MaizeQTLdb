import { Mail } from 'lucide-react'
import PageHero from '../components/PageHero'

export default function Contact() {
  return (
    <div>
      <PageHero
        eyebrow="Get in touch"
        title="Contact"
        subtitle="Corrections, missing studies, data submissions and collaboration enquiries are welcome."
        variant="side"
      />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-2 border-green-200 bg-gradient-to-br from-green-50 to-white">
          <h3 className="font-semibold text-wheat-900">Data, website and technical issues</h3>
          <p className="text-sm text-wheat-700">
            For a wrong position, a misclassified trait, a study we have missed, broken links or feature requests,
            write to the maintainer. Please give the record ID (e.g. SQ01234) where you can.
          </p>
          <p className="flex items-center gap-2 text-sm">
            <Mail className="h-4 w-4 text-green-700" />
            <span><strong>Ankush Sharma</strong>, <a className="underline" href="mailto:mr.ank2999@gmail.com?subject=MaizeQTLdb">mr.ank2999@gmail.com</a></span>
          </p>
        </div>
        <div className="card space-y-2">
          <h3 className="font-semibold text-wheat-900">Errors that come from a source database</h3>
          <p className="text-sm text-wheat-700">
            Every record names the resource it came from. If the error is in that resource's own entry rather than in
            our handling of it, tell us and we will pass it on, so that it is fixed at the source as well as here.
          </p>
        </div>
      </div>
    </div>
  )
}
