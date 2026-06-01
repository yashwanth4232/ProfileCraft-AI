import PortfolioSections from './PortfolioSections';
import ThemeRenderer from './ThemeRenderer';

function profilePhotoName(assets) {
  return assets?.profilePhoto?.[0]?.name;
}

export default function PortfolioRenderer({ portfolio }) {
  const portfolioData = portfolio.portfolioData || {};
  const assets = portfolio.assets || {};

  return (
    <ThemeRenderer theme={portfolio.theme}>
      {(styles) => (
        <div className="min-h-full">
          <section className={`px-5 py-16 sm:px-8 lg:py-24 ${styles.hero}`}>
            <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-[1fr_260px]">
              <div>
                <p className={`text-sm font-bold uppercase ${styles.accent}`}>{portfolioData.hero?.headline}</p>
                <h1 className="mt-4 text-4xl font-bold leading-tight tracking-normal sm:text-6xl">
                  {portfolioData.hero?.name}
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-8 opacity-85">{portfolioData.hero?.subheadline}</p>
                <a href="#contact" className={`mt-7 inline-flex rounded-lg px-5 py-3 text-sm font-bold ${styles.button}`}>
                  {portfolioData.hero?.cta || portfolioData.callToAction?.buttonLabel || 'Contact Me'}
                </a>
              </div>
              <div className={`rounded-lg border p-6 text-center ${styles.card}`}>
                <div className="mx-auto grid h-40 w-40 place-items-center rounded-lg bg-black/10 text-sm font-semibold">
                  {profilePhotoName(assets) || 'Profile Photo'}
                </div>
              </div>
            </div>
          </section>
          <div id="contact">
            <PortfolioSections portfolioData={portfolioData} assets={assets} styles={styles} />
          </div>
        </div>
      )}
    </ThemeRenderer>
  );
}
