import { mount } from '../app/shell';
import Lab from '../pages/laboratorija';
import Mine from '../pages/mano';

mount('index', ({ sub }) => (sub[0] === 'matematika' ? <Mine /> : <Lab />));
