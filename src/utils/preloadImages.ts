import childHealthIcon from '../assets/child_health.png';
import diabetesCareIcon from '../assets/diabetes_care.png';
import drSakthiImage from '../assets/dr_sakthi_image.jpeg';
import generalConsultationIcon from '../assets/general_consulation.png';
import homeBg from '../assets/home-bg.png';
import mainServicesImg from '../assets/main_services.png';
import respiratoryCareIcon from '../assets/respiratory_care.png';

/** Critical assets required for the initial Welcome / Splash screen */
export const SPLASH_IMAGES = [
  '/assets/welcome-background.webp',
  '/assets/thai-clinic-logo.webp',
  childHealthIcon,
  diabetesCareIcon,
  respiratoryCareIcon,
  generalConsultationIcon,
];

/** App images preloaded after the first screen has rendered */
export const REMAINING_IMAGES = [
  drSakthiImage,
  homeBg,
  mainServicesImg,
];

function preloadImageGroup(images: string[]): Promise<void> {
  return new Promise((resolve) => {
    let loadedCount = 0;
    const total = images.length;

    if (total === 0) {
      resolve();
      return;
    }

    images.forEach((src) => {
      const img = new Image();
      img.src = src;
      const handleDone = () => {
        loadedCount++;
        if (loadedCount >= total) {
          resolve();
        }
      };
      img.onload = handleDone;
      img.onerror = handleDone;
    });
  });
}

/** Preload splash screen essential images */
export function preloadSplashImages(): Promise<void> {
  return preloadImageGroup(SPLASH_IMAGES);
}

/** Preload remaining app images in background */
export function preloadRemainingImages(): Promise<void> {
  return preloadImageGroup(REMAINING_IMAGES);
}

