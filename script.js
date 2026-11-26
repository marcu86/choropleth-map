const EDUCATION_URL =
  "https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/for_user_education.json";
const COUNTIES_URL =
  "https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/counties.json";

const mapSize = {
  width: 960,
  height: 620
};

const greens = [
  "#edf8e9", "#c7e9c0", "#a1d99b", "#74c476",
  "#41ab5d", "#238b45", "#005a32"
];

const svg = d3
  .select("#chart")
  .append("svg")
  .attr("width", mapSize.width)
  .attr("height", mapSize.height);

const tooltip = d3
  .select("body")
  .append("div")
  .attr("id", "tooltip");

const geoPath = d3.geoPath();

Promise.all([d3.json(COUNTIES_URL), d3.json(EDUCATION_URL)]).then(
  ([usTopology, educationList]) => {
    // Indexar los datos educativos por código FIPS para búsqueda rápida O(1)
    const eduByFips = new Map(educationList.map((item) => [item.fips, item]));

    const minEdu = d3.min(educationList, (d) => d.bachelorsOrHigher);
    const maxEdu = d3.max(educationList, (d) => d.bachelorsOrHigher);

    const colorScale = d3
      .scaleQuantize()
      .domain([minEdu, maxEdu])
      .range(greens);

    const countiesGeo = topojson.feature(
      usTopology,
      usTopology.objects.counties
    ).features;

    // Dibujar los condados (.county)
    svg
      .append("g")
      .selectAll("path")
      .data(countiesGeo)
      .enter()
      .append("path")
      .attr("class", "county")
      .attr("d", geoPath)
      .attr("data-fips", (d) => d.id)
      .attr("data-education", (d) => {
        const match = eduByFips.get(d.id);
        return match ? match.bachelorsOrHigher : 0;
      })
      .attr("fill", (d) => {
        const match = eduByFips.get(d.id);
        return match ? colorScale(match.bachelorsOrHigher) : "#ccc";
      })
      .on("mouseover", (event, d) => {
        const match = eduByFips.get(d.id);
        const pct = match ? match.bachelorsOrHigher : 0;
        const label = match
          ? `${match.area_name}, ${match.state}: ${pct}%`
          : "Sin datos";

        tooltip
          .style("opacity", 1)
          .style("left", `${event.pageX + 12}px`)
          .style("top", `${event.pageY - 35}px`)
          .attr("data-education", pct)
          .html(label);
      })
      .on("mouseout", () => {
        tooltip.style("opacity", 0);
      });

    // Contorno blanco de los estados
    svg
      .append("path")
      .datum(
        topojson.mesh(usTopology, usTopology.objects.states, (a, b) => a !== b)
      )
      .attr("fill", "none")
      .attr("stroke", "#ffffff")
      .attr("stroke-linejoin", "round")
      .attr("d", geoPath);

    // Leyenda obligatoria (#legend)
    const legendWidth = 280;
    const legendHeight = 14;
    const cellW = legendWidth / greens.length;

    const legend = svg
      .append("g")
      .attr("id", "legend")
      .attr("transform", "translate(600, 35)");

    legend
      .selectAll("rect")
      .data(greens)
      .enter()
      .append("rect")
      .attr("x", (d, i) => i * cellW)
      .attr("y", 0)
      .attr("width", cellW)
      .attr("height", legendHeight)
      .attr("fill", (d) => d);

    const legendScale = d3
      .scaleLinear()
      .domain([minEdu, maxEdu])
      .range([0, legendWidth]);

    const thresholds = greens.map((c) => colorScale.invertExtent(c)[0]);
    thresholds.push(maxEdu);

    const legendAxis = d3
      .axisBottom(legendScale)
      .tickValues(thresholds)
      .tickFormat((v) => `${Math.round(v)}%`);

    legend
      .append("g")
      .attr("transform", `translate(0, ${legendHeight})`)
      .call(legendAxis);
  }
);
