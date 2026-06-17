/* =========================================================
   TITANS FC — site config.
   Supabase URL + publishable key are filled in.
   The publishable key is safe in the browser: it can only
   read the 3 views granted in sql/02_views.sql.
   ========================================================= */
window.TITANS = {
  SUPABASE_URL: "https://tfjruplazydvoekwdsfz.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_Lzyuuiy-mVX_EGejHy4SHQ_2mEqNlAy",

  // Your team's YouTube channel handle or a live URL (optional, for the Watch page)
  YOUTUBE: "@YourChannelHandle",

  // Sponsors (edit freely)
  SPONSORS: [
    { name: "Become a Titans sponsor", url: "mailto:athletics@chandlerprep.org" }
  ],

  TEAM_NAME: "Titans FC",
  TEAM_SUBTITLE: "Chandler Prep · Boys Soccer",
  MOTTO: "Verum · Bonum · Pulchrum"
};
