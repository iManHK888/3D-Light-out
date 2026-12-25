import './styles/base.css';
import './styles/desktop.css';
import './styles/mobile.css';
import { bootstrapApp } from './app/bootstrap';
import { detectInitialPlatform } from './app/platformProfile';

bootstrapApp(detectInitialPlatform());
