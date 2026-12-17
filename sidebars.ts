import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docsSidebar: [
    {
      type: 'category',
      label: 'Getting Started',
      collapsed: false,
      items: [
        'getting-started/installation',
        'getting-started/store-setup',
        'getting-started/project-structure',
      ],
    },
    {
      type: 'category',
      label: 'Contributing',
      items: [
        {type: 'doc', id: 'getting-started/contributing', label: 'Overview'},
        {
          type: 'category',
          label: 'Automated Checks',
          items: [
            'tooling/workflows',
            'tooling/php-cs-fixer',
            'tooling/phpstan',
          ],
        },
        'getting-started/improve-the-manual',
      ],
    },
    {
      type: 'category',
      label: 'Architecture',
      items: [
        'architecture/overview',
        'architecture/database-schema',
        'architecture/background-work',
        'architecture/stored-results',
        'architecture/order-emails',
        'architecture/multilingual',
        'architecture/caches',
        'architecture/integrity-and-security',
      ],
    },
    {
      type: 'category',
      label: 'Plugin Development',
      items: [
        'plugins/overview',
        'plugins/plugin-generator',
        'plugins/calling-core',
        {
          type: 'category',
          label: 'Payment plugins',
          items: [
            {type: 'doc', id: 'plugins/payment-plugins', label: 'Guide'},
            {type: 'doc', id: 'plugins/payment-plugin-events', label: 'Events'},
            {type: 'doc', id: 'plugins/payment-plugin-money', label: 'Payments, refunds and webhooks'},
            {type: 'doc', id: 'plugins/payment-plugin-disputes', label: 'Card disputes'},
            {type: 'doc', id: 'plugins/payment-plugin-example', label: 'Complete example'},
          ],
        },
        {
          type: 'category',
          label: 'Shipping plugins',
          items: [
            {type: 'doc', id: 'plugins/shipment-plugins', label: 'Guide'},
            {type: 'doc', id: 'plugins/shipment-plugin-events', label: 'Events'},
            {type: 'doc', id: 'plugins/shipment-plugin-example', label: 'Complete example'},
          ],
        },
        'plugins/form-field-plugins',
        {
          type: 'category',
          label: 'Item field plugins',
          items: [
            {type: 'doc', id: 'plugins/item-field-plugins', label: 'Guide'},
            {type: 'doc', id: 'plugins/item-field-plugin-events', label: 'Events'},
            {type: 'doc', id: 'plugins/item-field-plugin-example', label: 'Complete example'},
          ],
        },
        'plugins/media-plugins',
        'plugins/search-plugins',
        {
          type: 'category',
          label: 'Feature plugins',
          items: [
            {type: 'doc', id: 'plugins/admin-screen-plugins', label: 'Extending admin screens'},
            {type: 'doc', id: 'plugins/admin-screen-events', label: 'Admin screen events'},
            {type: 'doc', id: 'plugins/admin-screen-example', label: 'Complete example'},
            {type: 'doc', id: 'plugins/admin-screen-ajax', label: 'Calling your plugin from the browser'},
            {type: 'doc', id: 'plugins/admin-panels', label: 'Creating an admin panel'},
            {type: 'doc', id: 'plugins/admin-panel-example', label: 'Complete admin panel example'},
          ],
        },
        'plugins/background-work-plugins',
        'plugins/system-console-task-plugins',
      ],
    },
    {
      type: 'category',
      label: 'Events',
      items: [
        'events/how-events-reach-a-plugin',
        'events/flows',
        'events/order-and-cart-events',
        'events/item-and-catalogue-events',
        'events/stock-events',
        'events/document-events',
        'events/notification-and-setup-events',
        'events/event-index',
      ],
    },
    {
      type: 'category',
      label: 'Services',
      items: [
        'services/overview',
        {
          type: 'category',
          label: 'Catalogue',
          items: [
            'services/products-admin',
            'services/products',
            'services/labels',
            'services/product-page',
            'services/shortcodes',
            'services/listing',
          ],
        },
        {
          type: 'category',
          label: 'Prices',
          items: [
            'services/pricing',
            'services/discounts',
            'services/price-check',
          ],
        },
        'services/cart-and-checkout',
        'services/orders',
        'services/customer-account',
        'services/privacy',
        'services/payments-and-shipments',
        'services/countries-and-regions',
        'services/disputes',
        'services/documents',
        'services/stock',
        'services/stock-alerts',
        'services/notifications',
        'services/action-log',
      ],
    },
    {
      type: 'category',
      label: 'Storefront modules',
      items: [
        'modules/filters',
        'modules/cart',
        'modules/catalog',
        'modules/easy-articles',
        'modules/search',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      items: [
        'reference/glossary',
      ],
    },
  ],
  apiSidebar: [
    {
      type: 'category',
      label: 'REST API',
      collapsed: false,
      items: [
        'api/overview',
        'api/integrating',
        'api/catalogue',
        'api/variants',
        'api/customers-and-configuration',
        'api/orders',
        'api/documents-and-tasks',
        'api/notifications',
        'api/shop-tools',
      ],
    },
  ],
};

export default sidebars;
