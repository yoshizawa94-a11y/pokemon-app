import React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart } from '@fortawesome/free-solid-svg-icons';

const Card = ({ pokemon, toggleFavorite, favorites }) => {

    // favorites配列に現在のポケモンのIDが含まれているかチェック
    const isFavorite = favorites.includes(pokemon.id);

    return (
        <div className="card">
            <FontAwesomeIcon
                onClick={() => toggleFavorite(pokemon.id)}
                icon={faHeart}
                className={ isFavorite ? 'favorite' : 'unfavorite' }
            />
            
            <div className="cardImg">
                <img src={pokemon.sprites.front_default} alt="" />
            </div>
            <h3 className="cardName">{pokemon.name}</h3>
            <div className="cardTypes">
                <div>タイプ：{pokemon.typeString}</div>
            </div>
            <div className="cardInfo">
                <div className="cardData">
                    <p className="title">高さ：{pokemon.displayHeight} m</p>
                </div>
                <div className="cardData">
                    <p className="title">重さ：{pokemon.displayWeight} kg</p>
                </div>
                <div className="cardData">
                    <p className="title">特性：{pokemon.abilityString}</p>
                </div>
            </div>
        </div>
    )
}

export default Card