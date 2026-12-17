import { useEffect, useRef, useState } from 'react';
import type { SiteData } from '../types/site';
import DeadStar from '../graphics/DeadStar';

interface HomeProps {
  data: SiteData;
}

export default function Home({ data }: HomeProps) {
  const { studio, collections, projects } = data;
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const workRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    return () => { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); cancelAnimationFrame(frame); };
  }, []);
  const outlinks = [
    {
      name: 'BuiltByBit',
      url: studio.links.builtbybit,
      description: 'Roblox systems, templates, support, and updates.',
    },
    {
      name: 'YouTube',
      url: studio.links.youtube,
      description: 'Demos, breakdowns, experiments, and devlogs.',
    },
  ];

  return (
    <div className="home">
      <div className="reading-progress" style={{ transform: `scaleX(${scrollProgress / 100})` }} aria-hidden="true" />
      <section className="hero">
        <DeadStar />

        <div className="shell">
          <h1>
            Starless<br />
            <span>Studios</span>
          </h1>
          <p>{studio.tagline}</p>
          <div className="hero-actions">
            <a className="btn btn-solid" href="#work">Explore the work</a>
            <a
              className="btn btn-ghost"
              href={studio.links.builtbybit}
              target="_blank"
              rel="noopener noreferrer"
            >
              BuiltByBit
            </a>
          </div>
        </div>

        <p className="hint">Move to disturb · drag to rotate</p>
      </section>

      <section className="band work-index" id="work" ref={workRef}>
        <div className="shell">
          <div className="band-head work-index-head">
            <p className="section-kicker">What we build</p>
            <h2>Built for Roblox.</h2>
            <p>
              Explore our Roblox Studio systems, assets, and developer tools.
            </p>
          </div>

          <div className="collection-nav" onMouseLeave={() => setActiveCollection(null)}>
            {collections.map((collection, index) => {
              const count = projects.filter((project) => project.category === collection.id).length;

              return (
                <a className={`collection-jump${activeCollection === collection.id ? ' collection-jump-active' : ''}`} href={`${import.meta.env.BASE_URL}collection/${collection.id}/`} key={collection.id} onMouseEnter={() => setActiveCollection(collection.id)} onFocus={() => setActiveCollection(collection.id)}>
                  <span className="collection-number">0{index + 1}</span>
                  <span className="collection-copy">
                    <small>{collection.eyebrow}</small>
                    <strong>{collection.title}</strong>
                    <span>{collection.description}</span>
                  </span>
                  <span className="collection-count">
                    {count.toString().padStart(2, '0')} {count === 1 ? 'project' : 'projects'}
                  </span>
                  <span className="collection-arrow" aria-hidden="true">↘</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band" id="studio">
        <div className="shell">
          <div className="band-head">
            <p className="section-kicker">About</p>
            <h2>Studio</h2>
          </div>
          <p className="studio-copy">
            Starless is a small independent studio building Roblox systems, assets, and developer tools.
            Our goal is to make useful things feel intentional, documented, and finished.
          </p>
        </div>
      </section>

      <section className="band" id="elsewhere">
        <div className="shell">
          <div className="band-head">
            <p className="section-kicker">Links</p>
            <h2>Elsewhere</h2>
          </div>
          <div className="outlinks">
            {outlinks.map(({ name, url, description }) => (
              <a className="outlink" href={url} target="_blank" rel="noopener noreferrer" key={name}>
                <b>{name}</b>
                <span>{description}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
