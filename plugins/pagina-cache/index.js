// Bewaart de afbeeldingen van de pdf-pagina's tussen twee Netlify-builds,
// zodat alleen een nieuwe of gewijzigde pdf opnieuw omgezet wordt (scheelt buildminuten).
const paden = ['public/paginas', 'src/data/paginas'];

export const onPreBuild = async ({ utils }) => {
  await utils.cache.restore(paden);
};

export const onPostBuild = async ({ utils }) => {
  await utils.cache.save(paden);
};
