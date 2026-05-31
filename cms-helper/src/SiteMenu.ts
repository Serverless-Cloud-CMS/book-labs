import logger from './Logger.js';

export interface SiteMenuData {
  site: {
    title: string;
    version: string;
  };
  library: {
    catalogData: Record<string, CatalogItem>;
  };
}

export interface CatalogItem {
  type: string;
  src: string;
  title: string;
}

export class SiteMenu {
  private site: SiteMenuData;

  constructor(siteMenu: SiteMenuData | null = null) {

    if (siteMenu === null || Object.keys(siteMenu).length === 0) {
      siteMenu = {
        site: {
          title: "Serverless CMS Example",
          version: "0.3.0"
        },
        library: {
          catalogData: {}
        }
      };
      logger.debug("New SiteMenu: ", siteMenu);
    } else {
      logger.debug("Existing SiteMenu: " + JSON.stringify(siteMenu));
    }
    this.site = siteMenu;
  }

  setTitle(title: string): void {
    this.site.site.title = title;
  }

  setVersion(version: string): void {
    this.site.site.version = version;
  }

  addcategory(title: string, src: string, template: string, id: string | null = null): void {
    let initSite = false;
    if (Object.keys(this.site.library.catalogData).length === 0) {
      initSite = true;
    }

    if (id === undefined || id === null) {
      id = template;
    }

    this.site.library.catalogData[id] = {
      "type": initSite ? "home" : template,
      "src": src,
      "title": title
    };
  }

  categoryExists(category: string): boolean {
    return this.site.library.catalogData.hasOwnProperty(category);
  }

  getSite(): SiteMenuData {
    return this.site;
  }
}

export default SiteMenu;