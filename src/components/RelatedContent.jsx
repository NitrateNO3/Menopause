import { Link } from 'react-router-dom'
import { ArrowRight } from './Icons'

// "Keep exploring" cards linking a page to related blogs, Learn articles, podcast episodes and guides.
// Reuses the blog "More from the blog" card styles so it matches the existing design.
export default function RelatedContent({ blogs = [], learn = [], episodes = [], guides = [], title = 'Keep exploring' }) {
  const items = [
    ...episodes.map((e) => ({ key: `e-${e.slug}`, to: `/podcast/${e.slug}`, label: 'Podcast', title: e.title, cta: 'Watch the episode' })),
    ...learn.map((a) => ({ key: `l-${a.slug}`, to: `/learn/${a.slug}`, label: 'Learn', title: a.title, cta: 'Read the guide' })),
    ...blogs.map((b) => ({ key: `b-${b.slug}`, to: `/blogs/${b.slug}`, label: 'Blog', title: b.title, cta: 'Read article' })),
    ...guides.map((g) => ({ key: `g-${g.slug}`, to: '/learn#resources', label: 'Free PDF guide', title: g.title, cta: 'Get the guide' })),
  ]
  if (!items.length) return null
  return (
    <section className="related-content" aria-labelledby="related-content-title">
      <h2 id="related-content-title" className="related-content__title">{title}</h2>
      <div className="blog-more">
        {items.map((item) => (
          <Link key={item.key} to={item.to} className="blog-more__card">
            <span className="blog-category">{item.label}</span>
            <h3>{item.title}</h3>
            <span className="blog-more__cta">
              {item.cta} <ArrowRight width={16} height={16} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
