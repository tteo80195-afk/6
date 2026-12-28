import type { ComponentType } from 'preact';
import { mount } from '../app/shell';
import Home from '../pages/home';
import Fair from '../pages/fair';
import Limits from '../pages/limits';
import Cost from '../pages/cost';
import Mine from '../pages/mano';
import Profile from '../pages/profile';
import '../ui/gulscias.css';

const PAGES: Record<string, ComponentType<{ sub: string[] }>> = { tikrinti: Fair, limitai: Limits, kaina: Cost, profilis: Profile, matematika: Mine };
mount('index', ({ sub }) => { const C = PAGES[sub[0]] ?? Home; return <C key={C === Fair ? sub.join('/') : sub[0] ?? ''} sub={sub.slice(1)} />; });
