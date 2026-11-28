import { config, collection, singleton, fields } from '@keystatic/core';

const focal = () => fields.select({
  label: 'Focal Point',
  description: 'Controls which part of the image stays visible when cropped by the container.',
  options: [
    { label: 'Center (default)', value: 'center' },
    { label: 'Top', value: 'top' },
    { label: 'Bottom', value: 'bottom' },
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
  ],
  defaultValue: 'center',
});

const img = (label, dir) => fields.object({
  src: fields.image({
    label,
    directory: `public/images/${dir}`,
    publicPath: `/images/${dir}/`,
  }),
  focal: focal(),
});

const imgArray = (label, dir) => fields.array(
  fields.object({
    src: fields.image({
      label: 'Image',
      directory: `public/images/${dir}`,
      publicPath: `/images/${dir}/`,
    }),
    focal: focal(),
  }),
  { label },
);

const galleryArray = (label, dir) => fields.array(
  fields.object({
    src: fields.image({
      label: 'Image',
      directory: `public/images/${dir}`,
      publicPath: `/images/${dir}/`,
    }),
    focal: focal(),
    orientation: fields.select({
      label: 'Orientation',
      description: 'Portrait fills a tall 3:4 slot. Landscape fills a shorter 4:3 slot.',
      options: [
        { label: 'Portrait (3:4 — vertical)', value: 'portrait' },
        { label: 'Landscape (4:3 — horizontal)', value: 'landscape' },
      ],
      defaultValue: 'portrait',
    }),
    title: fields.text({ label: 'Image Title (optional)' }),
    alt: fields.text({ label: 'Alt text', description: 'Describe the photo for screen readers, e.g. "Two hikers on a ridge at sunrise". Leave blank to use the title, then the page title.' }),
  }),
  {
    label,
    itemLabel: props => {
      const title = props.fields?.title?.value;
      const orientation = props.fields?.orientation?.value;
      const orientLabel = orientation === 'landscape' ? 'Landscape (4:3)' : 'Portrait (3:4)';
      return title ? `${title} — ${orientLabel}` : orientLabel;
    },
  },
);

// Highlights filmstrip (story + blog pages): uncropped photos with alt text.
// `image` is a plain path string, so no focal/orientation.
const highlightsArray = (dir) => fields.array(
  fields.object({
    image: fields.image({
      label: 'Image',
      directory: `public/images/${dir}`,
      publicPath: `/images/${dir}/`,
      validation: { isRequired: true },
    }),
    alt: fields.text({
      label: 'Alt text',
      description: 'Describe the photo for screen readers, e.g. "A red cabin under a starry sky".',
      validation: { length: { min: 1 } },
    }),
  }),
  {
    label: 'Highlights filmstrip',
    description: 'Up to 7 photos (5–7 works best) shown in a scrolling strip under the hero. Shown uncropped, so any orientation works. Leave empty to hide the strip.',
    validation: { length: { max: 7 } },
    itemLabel: props => props.fields.alt.value || 'Highlight',
  },
);

// SEO fields for a page: title tag, meta description and the image shown when the page is shared.
const ogImage = (dir) => fields.object({
  src: fields.image({ label: 'Image', directory: `public/images/${dir}/og`, publicPath: `/images/${dir}/og/` }),
}, { label: 'SEO: Share Image', description: 'Shown when the page is shared on social media or in messages. Landscape, ideally 1200×630. Leave blank to use the hero photo.' });
const seoFields = (dir, { title = '', description = '' } = {}) => ({
  metaTitle:       fields.text({ label: 'SEO: Page Title', description: title || 'About 60 characters. Leave blank to keep the current title.' }),
  metaDescription: fields.text({ label: 'SEO: Meta Description', multiline: true, description: description || 'About 155 characters. Leave blank to keep the current description.' }),
  ogImage:         ogImage(dir),
});

const isProd = import.meta.env.PROD || import.meta.env.KEYSTATIC_GITHUB_CLIENT_ID;

export default config({
  storage: isProd
    ? {
        kind: 'github',
        repo: {
          owner: 'mhutcheon92',
          name: 'hutcheon-photo',
        },
      }
    : { kind: 'local' },

  singletons: {

    siteSettings: singleton({
      label: 'Site Settings',
      path: 'content/settings',
      schema: {
        email:        fields.text({ label: 'Public Email Address', description: 'Shown in the footer and on the Contact page, and as the fallback if the form fails. Not where enquiries are sent (that is set in Vercel).' }),
        instagramUrl: fields.url({ label: 'Instagram Profile URL', description: 'e.g. https://www.instagram.com/yourhandle. Instagram links are hidden while this is blank.' }),
        locationLine: fields.text({ label: 'Location Line', description: 'Footer and Contact page. Leave blank for "Knoxville, Tennessee".' }),
      },
    }),

    homePage: singleton({
      label: 'Home',
      // The Family preview shows only while the Family page is in the nav (Family → Show in navigation).
      path: 'content/pages/home',
      schema: {
        ...seoFields('home', {
          title: 'Service + place + name, about 60 characters.',
          description: 'Elopement and family photography, Knoxville / Smokies, one differentiator. About 155 characters.',
        }),
        heroImage:    img('Hero Photo', 'home'),
        heroEyebrow:  fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:    fields.text({
          label: 'Hero Title',
          description: 'Wrap the gold-accented part in <em>...</em>, e.g. "Records of <em>My Life</em>"',
        }),
        heroSub:      fields.text({ label: 'Hero Subtitle', multiline: true }),
        heroLocation: fields.text({ label: 'Hero Location Tag' }),
        heroBody:     fields.text({ label: 'Hero Body Text', multiline: true }),
        adventurePreviewImage: img('Adventure Preview Image', 'home'),
        elopementPreviewImage: img('Elopement Preview Image', 'home'),
        aboutPortraitImage:     img('About Portrait Photo', 'home'),
        aboutPortraitAlt:       fields.text({ label: 'About Portrait — Alt Text', description: 'Describe the photo for screen readers, e.g. "Michael with a camera on a ridge above the Smokies".' }),
        aboutHeadline: fields.text({ label: 'About Headline', multiline: true }),
        aboutBody:     fields.text({ label: 'About Body',     multiline: true }),
        adventuresEyebrow: fields.text({ label: 'Adventures Preview — Eyebrow' }),
        adventuresTitle:   fields.text({ label: 'Adventures Preview — Title' }),
        adventuresSub:     fields.text({ label: 'Adventures Preview — Subtitle' }),
        adventuresLink:    fields.text({ label: 'Adventures Preview — Link Text' }),
        elopementsEyebrow: fields.text({ label: 'Elopements Preview — Eyebrow' }),
        elopementsTitle:   fields.text({ label: 'Elopements Preview — Title' }),
        elopementsSub:     fields.text({ label: 'Elopements Preview — Subtitle' }),
        elopementsLink:    fields.text({ label: 'Elopements Preview — Link Text' }),
        familyPreviewImage: img('Family Preview Image', 'home'),
        familyEyebrow: fields.text({ label: 'Family Preview — Eyebrow', description: 'Leave blank for "Family".' }),
        familyTitle:   fields.text({ label: 'Family Preview — Title', description: '2–3 words, parallel to "Your Adventure". Same as the Family page hero title.' }),
        familySub:     fields.text({ label: 'Family Preview — Tagline', description: 'One line, under ~8 words: the feeling of the session for parents. Same as the Family page tagline.' }),
        familyLink:    fields.text({ label: 'Family Preview — Link Text', description: 'Short, e.g. in the style of "View family sessions".' }),
        testimonials: fields.array(
          fields.relationship({ label: 'Testimonial', collection: 'testimonials' }),
          { label: 'Testimonials strip', description: 'Pick 1–2, mixed session types. Hidden when empty.', validation: { length: { max: 2 } } },
        ),
        ctaEyebrow:        fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:          fields.text({ label: 'CTA Title', multiline: true }),
        ctaSub:            fields.text({ label: 'CTA Subtitle' }),
        ctaButton:         fields.text({ label: 'CTA Button Text' }),
      },
    }),

    elopementsPage: singleton({
      label: 'Elopements',
      path: 'content/pages/elopements',
      schema: {
        navVisible: fields.checkbox({ label: 'Show in navigation', defaultValue: true }),
        metaTitle:       fields.text({ label: 'SEO: Page Title', description: 'e.g. "Smoky Mountain Elopement Photographer — Michael Hutcheon".' }),
        metaDescription: fields.text({ label: 'SEO: Meta Description', multiline: true, description: 'About 155 characters. Must match the Still price: packages from [price], story-led approach.' }),
        ogImage:         ogImage('elopements'),
        carouselImages:  imgArray('Carousel Slides', 'elopements'),
        heroEyebrow:     fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:       fields.text({ label: 'Hero Title' }),
        heroSub:         fields.text({ label: 'Hero Subtitle' }),
        heroLocation:    fields.text({ label: 'Hero Location Tag' }),
        introText:       fields.text({ label: 'Intro Paragraph', multiline: true }),
        introSig:        fields.text({ label: 'Intro Signature' }),
        galleryImages:   galleryArray('Gallery Images', 'elopements'),
        expectEyebrow:   fields.text({ label: 'What to Expect — Eyebrow' }),
        expectTitle:     fields.text({ label: 'What to Expect — Title' }),
        expectSteps: fields.array(
          fields.object({
            number: fields.text({ label: 'Step Number (e.g. 01)' }),
            title:  fields.text({ label: 'Step Title' }),
            text:   fields.text({ label: 'Step Text', multiline: true }),
          }),
          { label: 'What to Expect Steps', itemLabel: props => props.fields.title.value },
        ),
        pricingEyebrow: fields.text({ label: 'Investment — Eyebrow' }),
        pricingTitle:   fields.text({ label: 'Investment — Title', multiline: true }),
        pricingSub:     fields.text({ label: 'Investment — Subtitle' }),
        pricingTiers: fields.array(
          fields.object({
            name:        fields.text({ label: 'Tier Name' }),
            price:       fields.text({ label: 'Price (e.g. $2,500)' }),
            description: fields.text({ label: 'Description', multiline: true }),
          }),
          { label: 'Pricing Tiers', itemLabel: props => props.fields.name.value },
        ),
        engagementTitle:  fields.text({ label: 'Engagement Sessions — Heading', description: 'Plain, names the session type. The block is hidden on the live site until this and the text are filled in.' }),
        engagementText:   fields.text({ label: 'Engagement Sessions — Text', multiline: true, description: "2–3 sentences: who it's for, length, location approach, image count, turnaround." }),
        engagementPrice:  fields.text({ label: 'Engagement Sessions — Price', description: 'e.g. "From $650".' }),
        engagementButton: fields.text({ label: 'Engagement Sessions — Button Text', description: 'Leave blank for "Enquire".' }),

        testimonials: fields.array(
          fields.relationship({ label: 'Testimonial', collection: 'testimonials' }),
          { label: 'Testimonials', description: 'Pick 1–3. The section is hidden when empty.', validation: { length: { max: 3 } } },
        ),

        faqEyebrow: fields.text({ label: 'FAQ — Eyebrow' }),
        faqTitle:   fields.text({ label: 'FAQ — Title' }),
        faq: fields.array(
          fields.object({
            question: fields.text({ label: 'Question' }),
            answer:   fields.text({ label: 'Answer', multiline: true, description: '1–3 sentences. A question with no answer is hidden on the live site.' }),
          }),
          { label: 'FAQ', itemLabel: props => props.fields.question.value || 'Question' },
        ),

        ctaEyebrow:     fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:       fields.text({ label: 'CTA Title' }),
        ctaSub:         fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    familyPage: singleton({
      label: 'Family',
      path: 'content/pages/family',
      schema: {
        navVisible:      fields.checkbox({ label: 'Show in navigation', defaultValue: true, description: 'Untick to keep the page unlisted while you write it: hidden from the nav, footer, 404 page and sitemap, and asked not to appear in search.' }),
        metaTitle:       fields.text({ label: 'SEO: Page Title', description: 'e.g. "Knoxville Family Photographer — Michael Hutcheon". Leave blank for "Family — Michael Hutcheon".' }),
        metaDescription: fields.text({ label: 'SEO: Meta Description', multiline: true, description: 'About 155 characters. Family sessions and mini-sessions, price from.' }),

        ogImage:      ogImage('family'),
        heroImage:    img('Hero Photo', 'family'),
        heroEyebrow:  fields.text({ label: 'Hero Eyebrow', description: 'e.g. Family' }),
        heroTitle:    fields.text({ label: 'Hero Title', description: 'Same heading as the homepage Family door.' }),
        heroSub:      fields.text({ label: 'Hero Tagline', description: 'Same tagline as the homepage Family door.' }),
        heroLocation: fields.text({ label: 'Hero Location Tag', description: '"Place | Region", from the hero photo.' }),

        introText: fields.text({ label: 'Intro Paragraph', multiline: true, description: '2–4 sentences: what a session is like for parents and kids, why you do this, what they keep.' }),
        introSig:  fields.text({ label: 'Intro Signature', description: 'Optional, e.g. Michael' }),

        sessionEyebrow: fields.text({ label: 'How a Session Works — Eyebrow' }),
        sessionTitle:   fields.text({ label: 'How a Session Works — Title' }),
        sessionSteps: fields.array(
          fields.object({
            number: fields.text({ label: 'Step Number (e.g. 01)' }),
            title:  fields.text({ label: 'Step Title' }),
            text:   fields.text({ label: 'Step Text', multiline: true }),
          }),
          { label: 'How a Session Works — Steps', description: 'Before / The Session / After', itemLabel: props => props.fields.title.value || 'Step' },
        ),

        packagesEyebrow:   fields.text({ label: 'Packages — Eyebrow' }),
        packagesStatement: fields.text({ label: 'Packages — Intro Statement', multiline: true, description: 'Optional.' }),

        miniSession: fields.object({
          name:        fields.text({ label: 'Name' }),
          price:       fields.text({ label: 'Price (e.g. $250)' }),
          description: fields.text({ label: 'Description', multiline: true, description: 'Optional.' }),
          features:    fields.text({ label: 'Features (one per line)', multiline: true }),
          datesNote:   fields.text({ label: 'When dates run', description: 'One line, e.g. seasonal, limited slots.' }),
          bookingUrl:  fields.url({ label: 'Pixieset booking page URL', description: 'Leave blank to send people to the contact form instead.' }),
          buttonLabel: fields.text({ label: 'Button Text', description: 'Leave blank for "Book a slot".' }),
        }, { label: 'Card A: Mini-session' }),

        familySession: fields.object({
          name:        fields.text({ label: 'Name' }),
          price:       fields.text({ label: 'Price' }),
          description: fields.text({ label: 'Description', multiline: true, description: 'Optional.' }),
          features:    fields.text({ label: 'Features (one per line)', multiline: true }),
          buttonLabel: fields.text({ label: 'Button Text', description: 'Leave blank for "Enquire".' }),
        }, { label: 'Card B: Family session' }),

        travelSession: fields.object({
          show:        fields.checkbox({ label: 'Show this card', defaultValue: false }),
          name:        fields.text({ label: 'Name' }),
          price:       fields.text({ label: 'Price' }),
          description: fields.text({ label: 'Description', multiline: true }),
          features:    fields.text({ label: 'Features (one per line)', multiline: true }),
          buttonLabel: fields.text({ label: 'Button Text', description: 'Leave blank for "Enquire".' }),
        }, { label: 'Card C (optional): Travel mini-session', description: 'Hidden until "Show this card" is ticked.' }),

        alwaysIncluded: fields.array(fields.text({ label: 'Item' }), { label: 'Always Included Items' }),

        testimonials: fields.array(
          fields.relationship({ label: 'Testimonial', collection: 'testimonials' }),
          { label: 'Testimonials', description: 'Pick 1–3. The section is hidden when empty.', validation: { length: { max: 3 } } },
        ),

        faqEyebrow: fields.text({ label: 'FAQ — Eyebrow' }),
        faqTitle:   fields.text({ label: 'FAQ — Title' }),
        faq: fields.array(
          fields.object({
            question: fields.text({ label: 'Question' }),
            answer:   fields.text({ label: 'Answer', multiline: true, description: '1–3 sentences. A question with no answer is hidden on the live site.' }),
          }),
          { label: 'FAQ', itemLabel: props => props.fields.question.value || 'Question' },
        ),

        ctaEyebrow: fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:   fields.text({ label: 'CTA Title', description: 'Wrap accent words in <em>…</em>.' }),
        ctaSub:     fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    adventuresPage: singleton({
      label: 'My Adventures',
      path: 'content/pages/adventures',
      schema: {
        ...seoFields('adventures-page', { description: 'Personal travel and family stories. About 155 characters.' }),
        navVisible: fields.checkbox({ label: 'Show in navigation', defaultValue: true }),
        heroImage:    img('Hero Photo', 'adventures-page'),
        heroEyebrow:  fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:    fields.text({ label: 'Hero Title' }),
        heroSub:      fields.text({ label: 'Hero Subtitle' }),
        heroLocation: fields.text({ label: 'Hero Location Tag' }),
        storyOrder: fields.array(
          fields.relationship({ label: 'Story', collection: 'adventures' }),
          {
            label: 'Story order',
            description: 'Drag to set the order on My Adventures (top = first). Stories not in this list appear after these, alphabetically, so add new stories here.',
            itemLabel: (props) => props.value ?? 'Choose a story',
          }
        ),
        ctaEyebrow:   fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:     fields.text({ label: 'CTA Title' }),
        ctaSub:       fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    // The /investment page is gone (301 to /elopements#packages). These fields now feed the
    // packages section of the Your Adventure page only. Hero + nav fields kept so old content still loads.
    pricingPage: singleton({
      label: 'Packages (Elopements)',
      path: 'content/pages/pricing',
      schema: {
        navVisible: fields.checkbox({ label: 'Unused (old Investment page)', defaultValue: true }),
        heroImage:     img('Unused: Hero Photo (old Investment page)', 'pricing'),
        heroEyebrow:   fields.text({ label: 'Unused: Hero Eyebrow' }),
        heroTitle:     fields.text({ label: 'Unused: Hero Title' }),
        heroSub:       fields.text({ label: 'Unused: Hero Subtitle' }),
        heroLocation:  fields.text({ label: 'Unused: Hero Location Tag' }),
        introEyebrow:  fields.text({ label: 'Intro Eyebrow' }),
        introStatement: fields.text({ label: 'Intro Statement', multiline: true }),
        introBody:     fields.text({ label: 'Intro Body', multiline: true }),
        packages: fields.array(
          fields.object({
            name:        fields.text({ label: 'Package Name' }),
            price:       fields.text({ label: 'Price (e.g. $2,500)' }),
            description: fields.text({ label: 'Description', multiline: true }),
            features:    fields.text({ label: 'Features (one per line)', multiline: true }),
          }),
          { label: 'Packages', itemLabel: props => props.fields.name.value },
        ),
        alwaysIncluded: fields.array(
          fields.text({ label: 'Item' }),
          { label: 'Always Included Items' },
        ),
        addOnsParagraph1: fields.text({ label: 'Add-Ons Paragraph 1', multiline: true }),
        addOnsParagraph2: fields.text({ label: 'Add-Ons Paragraph 2', multiline: true }),
        ctaEyebrow: fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:   fields.text({ label: 'CTA Title' }),
        ctaSub:     fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    aboutPage: singleton({
      label: 'About',
      path: 'content/pages/about/',
      schema: {
        navVisible: fields.checkbox({ label: 'Show in navigation', defaultValue: true }),
        ...seoFields('about', { title: 'Name + origin + Knoxville.', description: 'Short Outsider Narrative hook. About 155 characters.' }),
        heroImage:      img('Hero Photo', 'about'),
        heroEyebrow:    fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:      fields.text({ label: 'Hero Title' }),
        heroSub:        fields.text({ label: 'Hero Subtitle' }),
        heroLocation:   fields.text({ label: 'Hero Location Tag' }),
        portraitImage:  img('Portrait Photo', 'about'),
        portraitAlt:    fields.text({ label: 'Portrait — Alt Text', description: 'Describe the photo for screen readers, e.g. "Michael Hutcheon smiling, camera in hand".' }),
        introEyebrow:   fields.text({ label: 'Intro Eyebrow' }),
        introStatement: fields.document({
          label: 'Intro Statement',
          description: 'Large display-font paragraph(s). Supports bold and italic.',
          formatting: { inlineMarks: { bold: true, italic: true } },
        }),
        introBody: fields.document({
          label: 'Intro Body',
          description: 'Smaller body paragraph(s) below the statement. Supports bold and italic.',
          formatting: { inlineMarks: { bold: true, italic: true } },
        }),
        narrativeImage:   img('Narrative Section Photo', 'about'),
        narrativeEyebrow: fields.text({ label: 'Narrative Eyebrow' }),
        narrativeTitle:   fields.text({ label: 'Narrative Title', description: 'Optional. Large italic heading under the eyebrow, like the Philosophy title.' }),
        narrativeBody: fields.document({
          label: 'Narrative Body',
          description: 'Press Enter for a new paragraph. Supports bold and italic.',
          formatting: { inlineMarks: { bold: true, italic: true } },
        }),
        philosophyImage:   img('Philosophy Section Photo', 'about'),
        philosophyEyebrow: fields.text({ label: 'Philosophy Eyebrow' }),
        philosophyTitle:   fields.text({ label: 'Philosophy Title' }),
        philosophyBody: fields.document({
          label: 'Philosophy Body',
          description: 'Press Enter for a new paragraph. Supports bold and italic.',
          formatting: { inlineMarks: { bold: true, italic: true } },
        }),
        ctaEyebrow: fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:   fields.text({ label: 'CTA Title' }),
        ctaSub:     fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    contactPage: singleton({
      label: 'Contact',
      path: 'content/pages/contact',
      schema: {
        navVisible: fields.checkbox({ label: 'Show in navigation', defaultValue: true }),
        ...seoFields('contact', { title: '"Contact" + name.', description: 'Enquiries for elopements and family sessions, 48-hour reply.' }),
        heroImage:       img('Hero Photo', 'contact'),
        heroEyebrow:     fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:       fields.text({ label: 'Hero Title' }),
        heroSub:         fields.text({ label: 'Hero Subtitle' }),
        heroLocation:    fields.text({ label: 'Hero Location Tag' }),
        thankYouEyebrow:  fields.text({ label: 'Thank You Eyebrow' }),
        thankYouMessage:  fields.text({ label: 'Thank You Message' }),
        formTypeLabel:    fields.text({ label: '"What are you planning?" Field Label', description: 'Leave blank for "What are you planning?"' }),
        formDateLabel:    fields.text({ label: 'Date Field Label' }),
        formWhoLabel:     fields.text({ label: '"Who\'s coming?" Field Label', description: 'Leave blank for "Who\'s coming?"' }),
        formWhoHelper:    fields.text({ label: '"Who\'s coming?" Helper Text', description: 'Shown inside the empty field, e.g. prompting number of people / kids\' ages, or "just us".' }),
        formLocationLabel: fields.text({ label: 'Location Field Label' }),
        formReferralLabel: fields.text({ label: 'Referral Field Label' }),
        formMessageLabel:  fields.text({ label: 'Message Field Label' }),
        formSubmitButton:  fields.text({ label: 'Submit Button Text' }),
        formConsent:       fields.text({ label: 'Consent Line', description: 'Short line under the button. A "Privacy" link to /privacy is added after it. Hidden when blank.' }),
        errorMessage:      fields.text({ label: 'Error Message', description: 'Shown if the form fails to send. The public email below is added as a fallback.' }),
      },
    }),

    blogListPage: singleton({
      label: 'Blog',
      path: 'content/pages/blog',
      schema: {
        navVisible: fields.checkbox({ label: 'Show in navigation', defaultValue: true }),
        heroImage:    img('Hero Photo', 'blog-page'),
        heroEyebrow:  fields.text({ label: 'Hero Eyebrow' }),
        heroTitle:    fields.text({ label: 'Hero Title' }),
        heroSub:      fields.text({ label: 'Hero Subtitle' }),
        heroLocation: fields.text({ label: 'Hero Location Tag' }),
        ctaEyebrow:   fields.text({ label: 'CTA Eyebrow' }),
        ctaTitle:     fields.text({ label: 'CTA Title' }),
        ctaSub:       fields.text({ label: 'CTA Subtitle' }),
      },
    }),

    privacyPage: singleton({
      label: 'Privacy',
      path: 'content/pages/privacy',
      schema: {
        title:           fields.text({ label: 'Page Title', description: 'Leave blank for "Privacy".' }),
        metaDescription: fields.text({ label: 'Meta Description', multiline: true }),
        updated:         fields.date({ label: 'Last Updated' }),
        body: fields.text({
          label: 'Policy Text',
          multiline: true,
          description: 'Markdown: "## " starts a heading, "- " starts a bullet, a blank line starts a new paragraph, [text](https://link) makes a link.',
        }),
      },
    }),

    notFoundPage: singleton({
      label: '404 (Page Not Found)',
      path: 'content/pages/not-found',
      schema: {
        message: fields.text({ label: 'Message', description: 'One plain line shown on any missing page.' }),
      },
    }),

  },

  collections: {

    testimonials: collection({
      label: 'Testimonials',
      slugField: 'names',
      path: 'content/testimonials/*',
      schema: {
        names:       fields.slug({ name: { label: 'Client first names', description: 'First names only, e.g. "Sarah & Tom".' } }),
        sessionType: fields.select({
          label: 'Session type',
          options: [
            { label: 'Elopement', value: 'elopement' },
            { label: 'Engagement / couples', value: 'engagement' },
            { label: 'Family session', value: 'family' },
            { label: 'Mini-session', value: 'mini-session' },
          ],
          defaultValue: 'elopement',
        }),
        quote:      fields.text({ label: 'Quote', multiline: true, description: "The client's own words." }),
        image:      img('Photo (optional)', 'testimonials'),
        imageAlt:   fields.text({ label: 'Photo alt text' }),
        permission: fields.checkbox({ label: 'I have written permission to publish this', defaultValue: false, description: 'Not shown on the site until ticked.' }),
      },
    }),

    adventures: collection({
      label: 'Adventures',
      slugField: 'title',
      path: 'content/adventures/*',
      schema: {
        title:     fields.slug({ name: { label: 'Title' } }),
        published: fields.checkbox({ label: 'Published', defaultValue: true, description: 'Untick to keep a Story as a draft: no page, and left out of My Adventures, Previous / Next and the sitemap.' }),
        eyebrow:   fields.text({ label: 'Eyebrow (location & date)' }),
        sub:       fields.text({ label: 'Caption', multiline: true }),
        gradient:  fields.text({ label: 'Placeholder gradient (CSS string)' }),
        image:     img('Hero Photo', 'adventures'),
        listImage: img('Listing Card Image', 'adventures'),
        metaDescription: fields.text({ label: 'SEO: Meta Description', multiline: true, description: 'About 155 characters. Leave blank to use the caption.' }),
        ogImage:         ogImage('adventures'),
        galleryImages: galleryArray('Gallery Images', 'adventures'),
        highlights: highlightsArray('adventures'),
        body: fields.array(
          fields.text({ label: 'Paragraph', multiline: true }),
          { label: 'Body paragraphs' },
        ),
        signature: fields.text({ label: 'Post Signature (default: — Michael)' }),
      },
    }),

    blogPosts: collection({
      label: 'Blog Posts',
      slugField: 'title',
      path: 'content/blog/*',
      schema: {
        title:     fields.slug({ name: { label: 'Title' } }),
        eyebrow:   fields.text({ label: 'Eyebrow (category & date)' }),
        sub:       fields.text({ label: 'Subtitle / dek', multiline: true }),
        gradient:  fields.text({ label: 'Placeholder gradient (CSS string)' }),
        image:     img('Hero Photo', 'blog'),
        listImage: img('Listing Card Image', 'blog'),
        highlights: highlightsArray('blog'),
        body: fields.array(
          fields.text({ label: 'Paragraph', multiline: true }),
          { label: 'Body paragraphs' },
        ),
      },
    }),

  },
});
