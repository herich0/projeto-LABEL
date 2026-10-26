import logo from '../assets/logosm.png'


type Props = {
  nome: string
}


export default function Header({
  nome
}: Props) {

  return (

    <header className="topo">

      <img
        src={logo}
        className="logo"
      />

      <h1>
        {nome}
        {' | '}
        Biblioteca SOCR@T-S
      </h1>

    </header>

  )

}