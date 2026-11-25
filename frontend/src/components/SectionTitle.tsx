import type { ReactNode } from 'react'
import InfoTooltip from './InfoTooltip'

/** Section heading, optionally with an info icon that explains the section. */
export default function SectionTitle({ title, info }: { title: string; info?: ReactNode }) {
  return (
    <div className="section__head">
      <h2 className="section__title">
        {title}
        {info && (
          <>
            {' '}
            <InfoTooltip content={info} label={`About ${title}`} />
          </>
        )}
      </h2>
    </div>
  )
}
