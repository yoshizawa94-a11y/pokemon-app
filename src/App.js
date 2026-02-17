import './App.css';
import './components/Card/Card.css';
import { useEffect, useState } from 'react';
import { getAllPokemon, getPokemon, getPokemonSpecies } from './utils/pokemon';
import Card from './components/Card/Card';
import Navbar from './components/Navbar/Navbar';


function App() {
  const initialURL = "https://pokeapi.co/api/v2/pokemon";

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(false);
  const [pokemonData, setPokemonData] = useState([]);
  const [nextURL, setNextURL] = useState("");
  const [prevURL, setPrevURL] = useState("");

  // 選択肢用のデータ
  const [generations, setGenerations] = useState([]);
  const [types, setTypes] = useState([]);

  // 現在の選択状態
  const [selectedGen, setSelectedGen] = useState("");
  const [selectedType, setSelectedType] = useState("");

  const [allFilteredResults, setAllFilteredResults] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 20;

  // お気に入り
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('pokemon-favorites');
    return saved ? JSON.parse(saved) : [];
  });

  // お気に入り検索条件
  const [checkFavorite, setCheckFavorite] = useState(false);

  const [masterPokemonList, setMasterPokemonList] = useState([]);

  useEffect(() => {
    const fetchPokemonData = async () => {
      // すべてのポケモンデータを取得
      let res = await getAllPokemon(initialURL);
      // 各ポケモンの詳細データ取得
      loadPokemon(res.results);
      setNextURL(res.next);
      setPrevURL(res.previous);
      setLoading(false);
    }
    fetchPokemonData();

    const fetchAllPokemonMaster = async () => {
      // 全ポケモンの「名前」と「URL」だけをガバッと取得
      const res = await fetch(initialURL + "?limit=2000");
      const data = await res.json();
      setMasterPokemonList(data.results); 
    };
    fetchAllPokemonMaster();

    const fetchMetaData = async () => {
      const genRes = await fetch("https://pokeapi.co/api/v2/generation/");
      const genData = await genRes.json();
      setGenerations(genData.results);

      const typeRes = await fetch("https://pokeapi.co/api/v2/type/");
      const typeData = await typeRes.json();
      const jaTypes = await Promise.all(
        typeData.results.map(async (t) => {
          const res = await fetch(t.url);
          const data = await res.json();
          const jaName = data.names.find(n => n.language.name === "ja-hrkt")?.name;
          return { name: jaName || t.name, url: t.url };
        })
      );
      setTypes(jaTypes.filter(t => t.name));
    };
    fetchMetaData();
  }, []);

  useEffect(() => {
    localStorage.setItem('pokemon-favorites', JSON.stringify(favorites));
  }, [favorites]);

  const loadPokemon = async (data) => {
    let _pokemonData = await Promise.all(
      data.map(async (pokemon) => {
        // 基本情報を取得
        let pokemonRecord = await getPokemon(pokemon.url);

        // 種族情報を取得 (日本語名のため)
        const speciesData = await getPokemonSpecies(pokemonRecord.species.url);

        // 日本語名を探して追加
        const japaneseName = speciesData.names.find(
          (name) => name.language.name === "ja-hrkt"
        );

        const japaneseTypes = await Promise.all(
          pokemonRecord.types.map(async (type) => {
            const typeRes = await fetch(type.type.url);
            const typeData = await typeRes.json();
            return typeData.names.find((n) => n.language.name === "ja-hrkt")?.name;
          })
        );
        const typeString = japaneseTypes.join(" / ");

        const japaneseAbilities = await Promise.all(
          pokemonRecord.abilities.map(async (ability) => {
            const abilityRes = await fetch(ability.ability.url);
            const abilityData = await abilityRes.json();
            return abilityData.names.find((n) => n.language.name === "ja-hrkt")?.name;
          })
        );
        const abilityString = japaneseAbilities.join(" / ");

        // PokeAPIは 高さが1/10メートル(dm)、重さが1/10キログラム(hg)単位なので10で割る
        const height = pokemonRecord.height / 10;
        const weight = pokemonRecord.weight / 10;

        // 元のデータに追加して返す
        return {
          ...pokemonRecord,
          name: japaneseName ? japaneseName.name : pokemonRecord.name,
          typeString: typeString,
          abilityString: abilityString,
          displayHeight: height,
          displayWeight: weight
        };
      })
    );
    setPokemonData(_pokemonData);
  };

  const handleNextPage = async () => {
    setLoading(true);
    let data = await getAllPokemon(nextURL);
    // 各ポケモンの詳細データ取得
    await loadPokemon(data.results);
    setNextURL(data.next);
    setPrevURL(data.previous);
    setLoading(false);
  };

  const handlePrevPage = async () => {
    setLoading(true);
    let data = await getAllPokemon(prevURL);
    // 各ポケモンの詳細データ取得
    await loadPokemon(data.results);
    setNextURL(data.next);
    setPrevURL(data.previous);
    setLoading(false);
  };

  // 図鑑番号順にソートするための関数
  const getPokemonIdFromUrl = (url) => {
    const parts = url.split("/").filter(Boolean);
    return parseInt(parts[parts.length - 1]);
  };

const handleSearch = async () => {   
    setLoading(true);
    setCurrentPage(0);

    let results = [...masterPokemonList];

    // 世代フィルターがある場合
    if (selectedGen) {
      const genRes = await fetch(selectedGen);
      const genData = await genRes.json();
      const genPokemonNames = genData.pokemon_species.map(p => p.name);
      results = results.filter(p => genPokemonNames.includes(p.name));
    }

    // タイプフィルターがある場合
    if (selectedType) {
      const typeRes = await fetch(selectedType);
      const typeData = await typeRes.json();
      const typePokemonNames = typeData.pokemon.map(p => p.pokemon.name);
      results = results.filter(p => typePokemonNames.includes(p.name));
    }

    // お気に入りフィルターがある場合
    if (checkFavorite) {
      results = results.filter(p => {
        const id = getPokemonIdFromUrl(p.url);
        return favorites.includes(id);
      });
    }

    // 図鑑番号順にソート
    results.sort((a, b) => getPokemonIdFromUrl(a.url) - getPokemonIdFromUrl(b.url));

    // pokemon_species の URL を通常の pokemon URL に変換して保存
    const formattedResults = results.map(p => ({
      name: p.name,
      url: `${initialURL}/${getPokemonIdFromUrl(p.url)}/`
    }));

    setAllFilteredResults(formattedResults);
    
    // 最初の20件を表示
    await showPage(formattedResults, 0);
    setLoading(false);
    setSearch(true);
  };

  // 特定のページを表示する処理
  const showPage = async (resultsList, page) => {
    setLoading(true);
    const start = page * itemsPerPage;
    const end = start + itemsPerPage;
    const slice = resultsList.slice(start, end);
    await loadPokemon(slice);
    setLoading(false);
  };

  // 次のページへ
  const handleSearchNext = async () => {
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    await showPage(allFilteredResults, nextPage);
  };

  // 前のページへ
  const handleSearchPrev = async () => {
    const prevPage = currentPage - 1;
    setCurrentPage(prevPage);
    await showPage(allFilteredResults, prevPage);
  };

  // お気に入り
  const toggleFavorite = (pokemonId) => {
    if (favorites.includes(pokemonId)) {
      // すでにある場合：filterを使ってそのIDを除外した新しい配列を作る
      const newFavorites = favorites.filter(id => id !== pokemonId);
      setFavorites(newFavorites);
    } else {
      // ない場合：スプレッド構文を使って新しい配列を作る
      setFavorites([...favorites, pokemonId]);
    }
  };

  return (
    <>
      <Navbar />
      <div className="App">
        {loading ? (
          <h1>ロード中・・・</h1>
        ) : (
            <div className='pokemonContainer'>
              世代：
              <label class="selectbox">
                <select onChange={(e) => setSelectedGen(e.target.value)} value={selectedGen}>
                  <option value="">世代を選択</option>
                  {generations.map((g, i) => (
                    <option key={i} value={g.url}>第 {i + 1} 世代</option>
                  ))}
                </select>
              </label>

              タイプ：
              <label class="selectbox">
                <select onChange={(e) => setSelectedType(e.target.value)} value={selectedType}>
                  <option value="">タイプを選択</option>
                  {types.map((t, i) => (
                    <option key={i} value={t.url}>{t.name}</option>
                  ))}
                </select>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={checkFavorite}
                  onChange={(e) => setCheckFavorite(e.target.checked)}
                />
                お気に入りだけ表示
              </label>

              <button className='searchButton' onClick={handleSearch}>検索</button>

              <div className="pokemonCardContainer">
                {pokemonData.map((pokemon, i) => {
                  return <Card key={i} pokemon={pokemon} toggleFavorite={toggleFavorite} favorites={favorites}/>
                })}
              </div>
            </div>
          )}
      </div>
      {search ? (
        <div className="btn">
          <button onClick={handleSearchPrev}>前へ</button>
          <button onClick={handleSearchNext}>次へ</button>
        </div>
      ) : (
        <div className="btn">
          <button onClick={handlePrevPage}>前へ</button>
          <button onClick={handleNextPage}>次へ</button>
        </div>
      )}
    </>
  );
}

export default App;
