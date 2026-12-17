import type { ProjectCollection, Studio } from '../types/site';
import StudioMark from './StudioMark';
import { useAuth } from '../auth/AuthProvider';

interface HeaderProps {
  studio: Studio;
  collections: ProjectCollection[];
}

export default function Header({ studio, collections }: HeaderProps) {
  const { builtbybit, youtube } = studio.links;
  const { session, loading } = useAuth();

  return (
    <header className="masthead">
      <div className="shell">
        <a className="mark" href={import.meta.env.BASE_URL} aria-label={`${studio.name}, home`}>
          <StudioMark />
          Starless <i>Studios</i>
        </a>

        <nav className="nav" aria-label="Main navigation">
          {collections.map((collection) => (
            <a href={`${import.meta.env.BASE_URL}collection/${collection.id}/`} key={collection.id}>
              {collection.eyebrow}
            </a>
          ))}
        </nav>

        <details className="mobile-nav">
          <summary aria-label="Open navigation">Menu</summary>
          <nav aria-label="Mobile navigation">
            {collections.map(collection => <a href={`${import.meta.env.BASE_URL}collection/${collection.id}/`} key={collection.id}>{collection.eyebrow}</a>)}
            <a href={builtbybit} target="_blank" rel="noopener noreferrer">BuiltByBit</a>
            <a href={youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
          </nav>
        </details>
        <nav className="header-links" aria-label="Elsewhere">
          <a href={builtbybit} target="_blank" rel="noopener noreferrer">BuiltByBit</a>
          <a href={youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
        </nav>

        <div className="header-account">
          {loading ? <span aria-label="Loading account">…</span> : session ? (
            <a className="cta" href={import.meta.env.BASE_URL + '#/account'}>Account</a>
          ) : (
            <>
              <a href={import.meta.env.BASE_URL + '#/login'}>Log in</a>
              <a className="cta" href={import.meta.env.BASE_URL + '#/signup'}>Sign up</a>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
