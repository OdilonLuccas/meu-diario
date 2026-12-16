// Só existe neste computador: a versão para a internet não leva a retrospectiva.
export default { permalink: process.env.BLOG_PREVIA === "1" ? "/retrospectiva/" : false };
